const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');
const { tokenLimitMiddleware, recordTokenUsage, estimateTokensFromRequest } = require('../middleware/tokenLimits');

const router = express.Router();
const prisma = new PrismaClient();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);


// POST /api/chat/send
router.post('/send', verifyToken, tokenLimitMiddleware, async (req, res) => {
  try {
    const { message, conversacion_id } = req.body;
    const userId = req.user.id;

    if (!message || !conversacion_id) {
      return res.status(400).json({ error: 'Mensaje y ID de conversación requeridos' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'API key de Gemini no configurada' });
    }

    // Obtener la conversación con el agente
    const conversacion = await prisma.conversacion.findFirst({
      where: {
        id: parseInt(conversacion_id),
        usuario_id: userId
      },
      include: {
        agente_ia: true,
        mensajes: {
          orderBy: { created_at: 'asc' },
          take: 20 // Últimos 20 mensajes para contexto
        }
      }
    });

    if (!conversacion) {
      return res.status(404).json({ 
        error: 'Conversación no encontrada' 
      });
    }

    // Verificar que el usuario tenga acceso al agente
    const tieneAcceso = await prisma.usuarioAgente.findFirst({
      where: {
        usuario_id: userId,
        agente_id: conversacion.agente_ia.id,
        activo: true
      }
    });

    if (!tieneAcceso) {
      return res.status(403).json({ 
        error: 'No tienes acceso a este agente' 
      });
    }

    // Guardar el mensaje del usuario
    const mensajeUsuario = await prisma.mensaje.create({
      data: {
        contenido: message,
        tipo: 'user',
        conversacion_id: parseInt(conversacion_id)
      }
    });

    // Build conversation context from stored messages
    let conversationContext = '';
    if (conversacion.mensajes.length > 0) {
      conversationContext = conversacion.mensajes
        .map(msg => `${msg.tipo === 'user' ? 'Usuario' : 'Asistente'}: ${msg.contenido}`)
        .join('\n');
      conversationContext += '\n';
    }

    // Add user context and new message
    const userContext = `Usuario: ${req.user.nombre} (${req.user.tipo_usuario?.nombre || 'usuario'})`;
    
    // Prepare the system instruction with document context if available
    let systemInstruction = conversacion.agente_ia.prompt_sistema;
    if (conversacion.agente_ia.contexto_documentos) {
      systemInstruction = `${conversacion.agente_ia.prompt_sistema}\n\n${conversacion.agente_ia.contexto_documentos}`;
    }

    // Get model with agent configuration including document context
    const model = genAI.getGenerativeModel({ 
      model: conversacion.agente_ia.modelo || "gemini-2.5-flash",
      generationConfig: {
        temperature: conversacion.agente_ia.temperatura,
        topP: conversacion.agente_ia.top_p,
        topK: conversacion.agente_ia.top_k,
        maxOutputTokens: conversacion.agente_ia.max_tokens,
      },
      systemInstruction: systemInstruction
    });

    const prompt = `${conversationContext}${userContext}\nUsuario: ${message}\nAsistente:`;

    // Generate response from Gemini
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiResponse = response.text();

    // Calculate actual token usage
    const inputTokens = estimateTokensFromRequest(req);
    const outputTokens = Math.ceil(aiResponse.length / 4); // Rough estimation
    const totalTokens = inputTokens + outputTokens;

    // Record token usage
    try {
      await recordTokenUsage(
        userId,
        conversacion.agente_ia.id,
        parseInt(conversacion_id),
        inputTokens,
        outputTokens,
        conversacion.agente_ia.modelo || "gemini-2.5-flash",
        null // Cost estimation could be added here
      );
    } catch (tokenError) {
      console.error('Error recording token usage:', tokenError);
      // Continue processing even if token recording fails
    }

    // Guardar la respuesta del asistente
    const mensajeAsistente = await prisma.mensaje.create({
      data: {
        contenido: aiResponse,
        tipo: 'assistant',
        conversacion_id: parseInt(conversacion_id),
        tokens_usados: aiResponse.length // Aproximación
      }
    });

    // Actualizar timestamp de la conversación
    await prisma.conversacion.update({
      where: { id: parseInt(conversacion_id) },
      data: { updated_at: new Date() }
    });

    // Return the AI response
    res.json({
      success: true,
      response: aiResponse,
      timestamp: new Date().toISOString(),
      conversacion_id: parseInt(conversacion_id),
      mensaje_id: mensajeAsistente.id,
      agente: {
        id: conversacion.agente_ia.id,
        nombre: conversacion.agente_ia.nombre,
        avatar: conversacion.agente_ia.avatar
      },
      userId,
      tokenUsage: {
        inputTokens,
        outputTokens,
        totalTokens,
        currentUsage: req.tokenInfo?.currentUsage,
        limits: req.tokenInfo?.limits
      }
    });

  } catch (error) {
    console.error('Error en chat con IA:', error);
    
    // Handle specific Gemini API errors
    if (error.message?.includes('API_KEY')) {
      return res.status(500).json({ 
        error: 'Error de configuración de API',
        details: 'La clave de API de Gemini no es válida o no está configurada'
      });
    }
    
    if (error.message?.includes('QUOTA_EXCEEDED')) {
      return res.status(429).json({ 
        error: 'Límite de uso excedido',
        details: 'Se ha excedido la cuota de la API de Gemini'
      });
    }

    if (error.message?.includes('SAFETY')) {
      return res.status(400).json({ 
        error: 'Contenido bloqueado por seguridad',
        details: 'El mensaje contiene contenido que no puede ser procesado'
      });
    }

    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Error procesando la solicitud'
    });
  }
});

// GET /api/chat/agentes - Obtener agentes disponibles para el usuario
router.get('/agentes', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const agentes = await prisma.agenteIA.findMany({
      where: {
        activo: true,
        asignaciones: {
          some: {
            usuario_id: userId,
            activo: true
          }
        }
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        avatar: true
      },
      orderBy: {
        nombre: 'asc'
      }
    });

    res.json({
      success: true,
      agentes
    });
  } catch (error) {
    console.error('Error obteniendo agentes para chat:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// GET /api/chat/token-usage - Get user's token usage statistics
router.get('/token-usage', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { getUserTokenUsage } = require('../middleware/tokenLimits');
    
    const tokenUsage = await getUserTokenUsage(userId);
    
    res.json({
      success: true,
      ...tokenUsage
    });
  } catch (error) {
    console.error('Error getting token usage:', error);
    res.status(500).json({ 
      error: 'Error getting token usage statistics' 
    });
  }
});

module.exports = router;
