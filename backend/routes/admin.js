const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/admin/token-limits - Get all token limits
router.get('/token-limits', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const tokenLimits = await prisma.limiteTokens.findMany({
      include: {
        tipo_usuario: true
      },
      orderBy: {
        tipo_usuario: {
          nombre: 'asc'
        }
      }
    });

    res.json({
      success: true,
      tokenLimits
    });
  } catch (error) {
    console.error('Error getting token limits:', error);
    res.status(500).json({ 
      error: 'Error getting token limits' 
    });
  }
});

// PUT /api/admin/token-limits/:id - Update token limits
router.put('/token-limits/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { limite_diario, limite_semanal, limite_mensual, activo } = req.body;

    const updatedLimit = await prisma.limiteTokens.update({
      where: { id: parseInt(id) },
      data: {
        limite_diario: parseInt(limite_diario),
        limite_semanal: parseInt(limite_semanal),
        limite_mensual: parseInt(limite_mensual),
        activo: activo !== undefined ? activo : true
      },
      include: {
        tipo_usuario: true
      }
    });

    res.json({
      success: true,
      tokenLimit: updatedLimit
    });
  } catch (error) {
    console.error('Error updating token limits:', error);
    res.status(500).json({ 
      error: 'Error updating token limits' 
    });
  }
});

// GET /api/admin/token-usage - Get token usage statistics for all users
router.get('/token-usage', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { timeframe = 'daily', page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Calculate date range based on timeframe
    const now = new Date();
    let startDate;

    switch (timeframe) {
      case 'daily':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly':
        startDate = new Date(now.getTime() - (now.getDay() * 24 * 60 * 60 * 1000));
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    // Get aggregated usage by user
    const tokenUsage = await prisma.usoTokens.groupBy({
      by: ['usuario_id'],
      where: {
        fecha_uso: {
          gte: startDate
        }
      },
      _sum: {
        tokens_entrada: true,
        tokens_salida: true,
        tokens_total: true
      },
      _count: {
        id: true
      },
      orderBy: {
        _sum: {
          tokens_total: 'desc'
        }
      },
      take: parseInt(limit),
      skip: offset
    });

    // Get user details for the results
    const userIds = tokenUsage.map(usage => usage.usuario_id);
    const users = await prisma.usuario.findMany({
      where: {
        id: {
          in: userIds
        }
      },
      include: {
        tipo_usuario: true,
        dependencia: true
      }
    });

    // Combine usage data with user details
    const usageWithUsers = tokenUsage.map(usage => {
      const user = users.find(u => u.id === usage.usuario_id);
      return {
        ...usage,
        usuario: user
      };
    });

    // Get total count for pagination
    const totalCount = await prisma.usoTokens.groupBy({
      by: ['usuario_id'],
      where: {
        fecha_uso: {
          gte: startDate
        }
      }
    });

    res.json({
      success: true,
      usage: usageWithUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount.length,
        totalPages: Math.ceil(totalCount.length / limit)
      },
      timeframe,
      dateRange: {
        start: startDate.toISOString(),
        end: now.toISOString()
      }
    });
  } catch (error) {
    console.error('Error getting token usage:', error);
    res.status(500).json({ 
      error: 'Error getting token usage statistics' 
    });
  }
});

// GET /api/admin/token-usage/:userId - Get detailed token usage for a specific user
router.get('/token-usage/:userId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50, timeframe = 'monthly' } = req.query;
    const offset = (page - 1) * limit;

    // Calculate date range based on timeframe
    const now = new Date();
    let startDate;

    switch (timeframe) {
      case 'daily':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly':
        startDate = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'all':
        startDate = new Date(0); // Beginning of time
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get user details
    const user = await prisma.usuario.findUnique({
      where: { id: parseInt(userId) },
      include: {
        tipo_usuario: {
          include: {
            limites_tokens: true
          }
        },
        dependencia: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get detailed usage records
    const usageRecords = await prisma.usoTokens.findMany({
      where: {
        usuario_id: parseInt(userId),
        fecha_uso: {
          gte: startDate
        }
      },
      include: {
        agente: {
          select: {
            id: true,
            nombre: true
          }
        },
        conversacion: {
          select: {
            id: true,
            titulo: true
          }
        }
      },
      orderBy: {
        fecha_uso: 'desc'
      },
      take: parseInt(limit),
      skip: offset
    });

    // Get aggregated statistics
    const aggregatedStats = await prisma.usoTokens.aggregate({
      where: {
        usuario_id: parseInt(userId),
        fecha_uso: {
          gte: startDate
        }
      },
      _sum: {
        tokens_entrada: true,
        tokens_salida: true,
        tokens_total: true
      },
      _count: {
        id: true
      }
    });

    // Get total count for pagination
    const totalCount = await prisma.usoTokens.count({
      where: {
        usuario_id: parseInt(userId),
        fecha_uso: {
          gte: startDate
        }
      }
    });

    res.json({
      success: true,
      user,
      records: usageRecords,
      statistics: aggregatedStats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      },
      timeframe,
      dateRange: {
        start: startDate.toISOString(),
        end: now.toISOString()
      }
    });
  } catch (error) {
    console.error('Error getting user token usage:', error);
    res.status(500).json({ 
      error: 'Error getting user token usage' 
    });
  }
});

// GET /api/admin/users/:userId/conversaciones - Get conversations for a specific user (admin only)
router.get('/users/:userId/conversaciones', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Verify the user exists
    const user = await prisma.usuario.findUnique({
      where: { id: parseInt(userId) },
      include: {
        tipo_usuario: true,
        dependencia: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Get user's conversations
    const conversaciones = await prisma.conversacion.findMany({
      where: {
        usuario_id: parseInt(userId)
      },
      include: {
        agente_ia: {
          select: { id: true, nombre: true, avatar: true }
        },
        mensajes: {
          orderBy: { created_at: 'desc' },
          take: 1 // Solo el último mensaje para preview
        },
        _count: {
          select: { mensajes: true }
        }
      },
      orderBy: { updated_at: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    });

    // Get total count for pagination
    const totalCount = await prisma.conversacion.count({
      where: {
        usuario_id: parseInt(userId)
      }
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        tipo_usuario: user.tipo_usuario,
        dependencia: user.dependencia
      },
      conversaciones,
      pagination: {
        total: totalCount,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: (parseInt(offset) + parseInt(limit)) < totalCount
      }
    });
  } catch (error) {
    console.error('Error obteniendo conversaciones del usuario:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/admin/users/:userId/conversaciones/:conversacionId - Get specific conversation for a user (admin only)
router.get('/users/:userId/conversaciones/:conversacionId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId, conversacionId } = req.params;

    // Verify the user exists
    const user = await prisma.usuario.findUnique({
      where: { id: parseInt(userId) },
      select: { id: true, nombre: true, email: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Get the specific conversation
    const conversacion = await prisma.conversacion.findFirst({
      where: {
        id: parseInt(conversacionId),
        usuario_id: parseInt(userId)
      },
      include: {
        agente_ia: {
          select: { 
            id: true, 
            nombre: true, 
            avatar: true, 
            descripcion: true,
            prompt_sistema: true,
            temperatura: true,
            max_tokens: true,
            top_p: true,
            top_k: true
          }
        },
        mensajes: {
          orderBy: { created_at: 'asc' }
        }
      }
    });

    if (!conversacion) {
      return res.status(404).json({
        error: 'Conversación no encontrada'
      });
    }

    res.json({
      success: true,
      user,
      conversacion
    });
  } catch (error) {
    console.error('Error obteniendo conversación del usuario:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
