const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Function to check if user has exceeded token limits
async function checkTokenLimits(userId, estimatedTokens = 0) {
  try {
    // Get user with their individual token limits
    const user = await prisma.usuario.findUnique({
      where: { id: userId },
      include: { 
        limite_tokens: true,
        tipo_usuario: true
      }
    });

    if (!user) {
      return { allowed: false, message: 'User not found' };
    }

    // If user doesn't have individual limits, create default ones based on user type
    let limits = user.limite_tokens;
    if (!limits) {
      const defaultLimits = {
        admin: { diario: 50000, semanal: 300000, mensual: 1000000 },
        maestro: { diario: 20000, semanal: 100000, mensual: 300000 },
        alumno: { diario: 5000, semanal: 25000, mensual: 75000 },
        cliente: { diario: 10000, semanal: 50000, mensual: 150000 }
      };
      
      const userType = user.tipo_usuario?.nombre || 'cliente';
      const defaultLimit = defaultLimits[userType] || defaultLimits.cliente;
      
      limits = await prisma.limiteTokens.create({
        data: {
          usuario_id: userId,
          limite_diario: defaultLimit.diario,
          limite_semanal: defaultLimit.semanal,
          limite_mensual: defaultLimit.mensual
        }
      });
    }
    const now = new Date();

    // Calculate date ranges
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart.getTime() - (todayStart.getDay() * 24 * 60 * 60 * 1000));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get current usage
    const [dailyUsage, weeklyUsage, monthlyUsage] = await Promise.all([
      // Daily usage
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: {
            gte: todayStart
          }
        },
        _sum: {
          tokens_total: true
        }
      }),
      // Weekly usage
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: {
            gte: weekStart
          }
        },
        _sum: {
          tokens_total: true
        }
      }),
      // Monthly usage
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: {
            gte: monthStart
          }
        },
        _sum: {
          tokens_total: true
        }
      })
    ]);

    const currentDaily = dailyUsage._sum.tokens_total || 0;
    const currentWeekly = weeklyUsage._sum.tokens_total || 0;
    const currentMonthly = monthlyUsage._sum.tokens_total || 0;

    // Check limits including the estimated new tokens
    const newDaily = currentDaily + estimatedTokens;
    const newWeekly = currentWeekly + estimatedTokens;
    const newMonthly = currentMonthly + estimatedTokens;

    if (newDaily > limits.limite_diario) {
      return { 
        allowed: false, 
        message: `Daily token limit exceeded. Used: ${currentDaily}/${limits.limite_diario} tokens.`,
        currentUsage: { daily: currentDaily, weekly: currentWeekly, monthly: currentMonthly },
        limits: { daily: limits.limite_diario, weekly: limits.limite_semanal, monthly: limits.limite_mensual }
      };
    }

    if (newWeekly > limits.limite_semanal) {
      return { 
        allowed: false, 
        message: `Weekly token limit exceeded. Used: ${currentWeekly}/${limits.limite_semanal} tokens.`,
        currentUsage: { daily: currentDaily, weekly: currentWeekly, monthly: currentMonthly },
        limits: { daily: limits.limite_diario, weekly: limits.limite_semanal, monthly: limits.limite_mensual }
      };
    }

    if (newMonthly > limits.limite_mensual) {
      return { 
        allowed: false, 
        message: `Monthly token limit exceeded. Used: ${currentMonthly}/${limits.limite_mensual} tokens.`,
        currentUsage: { daily: currentDaily, weekly: currentWeekly, monthly: currentMonthly },
        limits: { daily: limits.limite_diario, weekly: limits.limite_semanal, monthly: limits.limite_mensual }
      };
    }

    return { 
      allowed: true, 
      currentUsage: { daily: currentDaily, weekly: currentWeekly, monthly: currentMonthly },
      limits: { daily: limits.limite_diario, weekly: limits.limite_semanal, monthly: limits.limite_mensual }
    };

  } catch (error) {
    console.error('Error checking token limits:', error);
    return { allowed: false, message: 'Error checking token limits' };
  }
}

// Function to record token usage
async function recordTokenUsage(userId, agenteId, conversacionId, tokensEntrada, tokensSalida, modeloUsado, costoEstimado = null) {
  try {
    const tokensTotal = tokensEntrada + tokensSalida;

    await prisma.usoTokens.create({
      data: {
        usuario_id: userId,
        agente_id: agenteId,
        conversacion_id: conversacionId,
        tokens_entrada: tokensEntrada,
        tokens_salida: tokensSalida,
        tokens_total: tokensTotal,
        modelo_usado: modeloUsado,
        costo_estimado: costoEstimado
      }
    });

    return { success: true };
  } catch (error) {
    console.error('Error recording token usage:', error);
    return { success: false, error: error.message };
  }
}

// Middleware function to check token limits before processing
async function tokenLimitMiddleware(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Estimate tokens for the request (simple estimation)
    const estimatedTokens = estimateTokensFromRequest(req);

    const limitCheck = await checkTokenLimits(userId, estimatedTokens);
    
    if (!limitCheck.allowed) {
      return res.status(429).json({
        message: limitCheck.message,
        currentUsage: limitCheck.currentUsage,
        limits: limitCheck.limits
      });
    }

    // Add usage info to request for later use
    req.tokenInfo = {
      currentUsage: limitCheck.currentUsage,
      limits: limitCheck.limits,
      estimatedTokens
    };

    next();
  } catch (error) {
    console.error('Error in token limit middleware:', error);
    res.status(500).json({ message: 'Error checking token limits' });
  }
}

// Simple token estimation function
function estimateTokensFromRequest(req) {
  // Simple estimation: 1 token ≈ 4 characters
  // This is a rough estimate, real token counting should be done with the AI model
  let textLength = 0;
  
  if (req.body.message) {
    textLength += req.body.message.length;
  }
  
  if (req.body.messages && Array.isArray(req.body.messages)) {
    req.body.messages.forEach(msg => {
      if (msg.content) textLength += msg.content.length;
    });
  }

  // Estimate: 1 token per 4 characters, with minimum of 100 tokens
  return Math.max(Math.ceil(textLength / 4), 100);
}

// Function to get user's current token usage
async function getUserTokenUsage(userId) {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart.getTime() - (todayStart.getDay() * 24 * 60 * 60 * 1000));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [dailyUsage, weeklyUsage, monthlyUsage, user] = await Promise.all([
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: { gte: todayStart }
        },
        _sum: { tokens_total: true }
      }),
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: { gte: weekStart }
        },
        _sum: { tokens_total: true }
      }),
      prisma.usoTokens.aggregate({
        where: {
          usuario_id: userId,
          fecha_uso: { gte: monthStart }
        },
        _sum: { tokens_total: true }
      }),
      prisma.usuario.findUnique({
        where: { id: userId },
        include: {
          tipo_usuario: {
            include: { limites_tokens: true }
          }
        }
      })
    ]);

    const limits = user?.tipo_usuario?.limites_tokens;

    return {
      currentUsage: {
        daily: dailyUsage._sum.tokens_total || 0,
        weekly: weeklyUsage._sum.tokens_total || 0,
        monthly: monthlyUsage._sum.tokens_total || 0
      },
      limits: limits ? {
        daily: limits.limite_diario,
        weekly: limits.limite_semanal,
        monthly: limits.limite_mensual
      } : null
    };
  } catch (error) {
    console.error('Error getting user token usage:', error);
    throw error;
  }
}

module.exports = {
  checkTokenLimits,
  recordTokenUsage,
  tokenLimitMiddleware,
  getUserTokenUsage,
  estimateTokensFromRequest
};
