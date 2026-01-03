const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/conversaciones - Obtener conversaciones del usuario
router.get('/', verifyToken, async (req, res) => {
  try {
    const { user } = req;
    const { agente_id, limit = 50, offset = 0 } = req.query;

    const whereClause = {
      usuario_id: user.id,
      ...(agente_id && { agente_ia_id: parseInt(agente_id) })
    };

    const conversaciones = await prisma.conversacion.findMany({
      where: whereClause,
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

    res.json({
      success: true,
      conversaciones
    });
  } catch (error) {
    console.error('Error obteniendo conversaciones:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/conversaciones/:id - Obtener conversación específica con mensajes
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { user } = req;

    const conversacion = await prisma.conversacion.findFirst({
      where: {
        id: parseInt(id),
        usuario_id: user.id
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
      conversacion
    });
  } catch (error) {
    console.error('Error obteniendo conversación:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// POST /api/conversaciones - Crear nueva conversación
router.post('/', verifyToken, async (req, res) => {
  try {
    const { agente_id, titulo } = req.body;
    const { user } = req;

    if (!agente_id) {
      return res.status(400).json({
        error: 'agente_id es requerido'
      });
    }

    // Verificar que el usuario tenga acceso al agente
    const agente = await prisma.agenteIA.findFirst({
      where: {
        id: parseInt(agente_id),
        activo: true,
        asignaciones: {
          some: {
            usuario_id: user.id,
            activo: true
          }
        }
      }
    });

    if (!agente) {
      return res.status(403).json({
        error: 'No tienes acceso a este agente'
      });
    }

    const conversacion = await prisma.conversacion.create({
      data: {
        titulo: titulo || `Chat con ${agente.nombre}`,
        usuario_id: user.id,
        agente_ia_id: parseInt(agente_id)
      },
      include: {
        agente_ia: {
          select: { id: true, nombre: true, avatar: true }
        }
      }
    });

    res.status(201).json({
      success: true,
      conversacion
    });
  } catch (error) {
    console.error('Error creando conversación:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// PUT /api/conversaciones/:id - Actualizar conversación (título principalmente)
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, activa } = req.body;
    const { user } = req;

    const conversacion = await prisma.conversacion.findFirst({
      where: {
        id: parseInt(id),
        usuario_id: user.id
      }
    });

    if (!conversacion) {
      return res.status(404).json({
        error: 'Conversación no encontrada'
      });
    }

    const updateData = {};
    if (titulo !== undefined) updateData.titulo = titulo;
    if (activa !== undefined) updateData.activa = activa;

    const conversacionActualizada = await prisma.conversacion.update({
      where: { id: parseInt(id) },
      data: updateData,
      include: {
        agente_ia: {
          select: { id: true, nombre: true, avatar: true }
        }
      }
    });

    res.json({
      success: true,
      conversacion: conversacionActualizada
    });
  } catch (error) {
    console.error('Error actualizando conversación:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// DELETE /api/conversaciones/:id - Eliminar conversación
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { user } = req;

    const conversacion = await prisma.conversacion.findFirst({
      where: {
        id: parseInt(id),
        usuario_id: user.id
      }
    });

    if (!conversacion) {
      return res.status(404).json({
        error: 'Conversación no encontrada'
      });
    }

    await prisma.conversacion.delete({
      where: { id: parseInt(id) }
    });

    res.json({
      success: true,
      message: 'Conversación eliminada correctamente'
    });
  } catch (error) {
    console.error('Error eliminando conversación:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
