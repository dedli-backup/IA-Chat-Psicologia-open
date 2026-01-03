const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { extractTextFromDocument, cleanupFile, prepareContextForAgent } = require('../utils/documentProcessor');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/agentes - Obtener agentes (admin: todos, usuario: asignados)
router.get('/', verifyToken, async (req, res) => {
  try {
    const { user } = req;
    let agentes;

    if (user.tipo_usuario.nombre === 'admin') {
      // Admin ve todos los agentes
      agentes = await prisma.agenteIA.findMany({
        include: {
          creado_por: {
            select: { id: true, nombre: true, email: true }
          },
          asignaciones: {
            include: {
              usuario: {
                select: { id: true, nombre: true, email: true }
              }
            }
          },
          _count: {
            select: {
              asignaciones: true,
              conversaciones: true
            }
          }
        },
        orderBy: {
          created_at: 'desc'
        }
      });
    } else {
      // Usuario normal solo ve agentes asignados
      agentes = await prisma.agenteIA.findMany({
        where: {
          asignaciones: {
            some: {
              usuario_id: user.id,
              activo: true
            }
          },
          activo: true
        },
        include: {
          creado_por: {
            select: { id: true, nombre: true, email: true }
          }
        },
        orderBy: {
          created_at: 'desc'
        }
      });
    }

    res.json({
      success: true,
      agentes
    });
  } catch (error) {
    console.error('Error obteniendo agentes:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// POST /api/agentes - Crear agente (solo admin) - Now with file upload support
router.post('/', verifyToken, verifyAdmin, upload.single('documento'), async (req, res) => {
  try {
    const {
      nombre,
      descripcion,
      avatar = '🤖',
      prompt_sistema,
      modelo = 'gemini-2.5-flash', // Updated to latest recommended model
      temperatura = 0.7,
      max_tokens = 1024,
      top_p = 0.8,
      top_k = 40
    } = req.body;

    if (!nombre || !descripcion || !prompt_sistema) {
      return res.status(400).json({
        error: 'Campos requeridos: nombre, descripcion, prompt_sistema'
      });
    }

    let contextoDocumentos = null;
    let archivoOriginal = null;
    let tipoArchivo = null;
    let fechaCargaArchivo = null;

    // Process uploaded document if present
    if (req.file) {
      try {
        console.log(`📄 Procesando documento: ${req.file.originalname}`);
        
        // Extract text from the uploaded document
        const extractedText = await extractTextFromDocument(
          req.file.path,
          req.file.mimetype,
          req.file.originalname
        );

        // Prepare the context for the agent
        contextoDocumentos = prepareContextForAgent(extractedText, req.file.originalname);
        archivoOriginal = req.file.originalname;
        tipoArchivo = req.file.mimetype;
        fechaCargaArchivo = new Date();

        console.log(`✅ Documento procesado exitosamente. Texto extraído: ${extractedText.length} caracteres`);

        // Clean up the uploaded file (we only need the extracted text)
        await cleanupFile(req.file.path);

      } catch (error) {
        console.error('Error procesando documento:', error);
        
        // Clean up the file if processing failed
        if (req.file && req.file.path) {
          await cleanupFile(req.file.path);
        }

        return res.status(400).json({
          error: 'Error procesando el documento',
          details: error.message
        });
      }
    }

    const agente = await prisma.agenteIA.create({
      data: {
        nombre,
        descripcion,
        avatar,
        prompt_sistema,
        modelo,
        contexto_documentos: contextoDocumentos,
        archivo_original: archivoOriginal,
        tipo_archivo: tipoArchivo,
        fecha_carga_archivo: fechaCargaArchivo,
        temperatura: parseFloat(temperatura),
        max_tokens: parseInt(max_tokens),
        top_p: parseFloat(top_p),
        top_k: parseInt(top_k),
        creado_por_id: req.user.id
      },
      include: {
        creado_por: {
          select: { id: true, nombre: true, email: true }
        }
      }
    });

    res.status(201).json({
      success: true,
      agente
    });
  } catch (error) {
    console.error('Error creando agente:', error);
    
    if (error.code === 'P2002') {
      return res.status(400).json({
        error: 'Ya existe un agente con ese nombre'
      });
    }

    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// PUT /api/agentes/:id - Actualizar agente (solo admin) - Now with file upload support
router.put('/:id', verifyToken, verifyAdmin, upload.single('documento'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nombre,
      descripcion,
      avatar,
      prompt_sistema,
      modelo,
      temperatura,
      max_tokens,
      top_p,
      top_k,
      activo,
      eliminar_documento // Flag to remove existing document
    } = req.body;

    const updateData = {};
    if (nombre !== undefined) updateData.nombre = nombre;
    if (descripcion !== undefined) updateData.descripcion = descripcion;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (prompt_sistema !== undefined) updateData.prompt_sistema = prompt_sistema;
    if (modelo !== undefined) updateData.modelo = modelo;
    if (temperatura !== undefined) updateData.temperatura = parseFloat(temperatura);
    if (max_tokens !== undefined) updateData.max_tokens = parseInt(max_tokens);
    if (top_p !== undefined) updateData.top_p = parseFloat(top_p);
    if (top_k !== undefined) updateData.top_k = parseInt(top_k);
    if (activo !== undefined) {
      // Handle both boolean and string values (from FormData)
      updateData.activo = activo === true || activo === 'true';
    }

    // Handle document removal
    if (eliminar_documento === 'true' || eliminar_documento === true) {
      updateData.contexto_documentos = null;
      updateData.archivo_original = null;
      updateData.tipo_archivo = null;
      updateData.fecha_carga_archivo = null;
    }

    // Process new uploaded document if present
    if (req.file) {
      try {
        console.log(`📄 Procesando nuevo documento: ${req.file.originalname}`);
        
        // Extract text from the uploaded document
        const extractedText = await extractTextFromDocument(
          req.file.path,
          req.file.mimetype,
          req.file.originalname
        );

        // Prepare the context for the agent
        updateData.contexto_documentos = prepareContextForAgent(extractedText, req.file.originalname);
        updateData.archivo_original = req.file.originalname;
        updateData.tipo_archivo = req.file.mimetype;
        updateData.fecha_carga_archivo = new Date();

        console.log(`✅ Nuevo documento procesado exitosamente. Texto extraído: ${extractedText.length} caracteres`);

        // Clean up the uploaded file
        await cleanupFile(req.file.path);

      } catch (error) {
        console.error('Error procesando nuevo documento:', error);
        
        // Clean up the file if processing failed
        if (req.file && req.file.path) {
          await cleanupFile(req.file.path);
        }

        return res.status(400).json({
          error: 'Error procesando el nuevo documento',
          details: error.message
        });
      }
    }

    const agente = await prisma.agenteIA.update({
      where: { id: parseInt(id) },
      data: updateData,
      include: {
        creado_por: {
          select: { id: true, nombre: true, email: true }
        },
        _count: {
          select: {
            asignaciones: true,
            conversaciones: true
          }
        }
      }
    });

    res.json({
      success: true,
      agente
    });
  } catch (error) {
    console.error('Error actualizando agente:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        error: 'Agente no encontrado'
      });
    }

    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// DELETE /api/agentes/:id - Eliminar agente (solo admin)
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.agenteIA.delete({
      where: { id: parseInt(id) }
    });

    res.json({
      success: true,
      message: 'Agente eliminado correctamente'
    });
  } catch (error) {
    console.error('Error eliminando agente:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        error: 'Agente no encontrado'
      });
    }

    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// POST /api/agentes/:id/asignar - Asignar agente a usuarios (solo admin)
router.post('/:id/asignar', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { usuarios_ids } = req.body;

    if (!Array.isArray(usuarios_ids) || usuarios_ids.length === 0) {
      return res.status(400).json({
        error: 'Se requiere un array de IDs de usuarios'
      });
    }

    // Verificar que el agente existe
    const agente = await prisma.agenteIA.findUnique({
      where: { id: parseInt(id) }
    });

    if (!agente) {
      return res.status(404).json({
        error: 'Agente no encontrado'
      });
    }

    // Crear asignaciones (ignorar duplicados)
    const asignaciones = await Promise.all(
      usuarios_ids.map(async (usuario_id) => {
        try {
          return await prisma.usuarioAgente.create({
            data: {
              usuario_id: parseInt(usuario_id),
              agente_id: parseInt(id),
              asignado_por_id: req.user.id
            },
            include: {
              usuario: {
                select: { id: true, nombre: true, email: true }
              }
            }
          });
        } catch (error) {
          if (error.code === 'P2002') {
            // Ya existe la asignación, la actualizamos a activa
            return await prisma.usuarioAgente.update({
              where: {
                usuario_id_agente_id: {
                  usuario_id: parseInt(usuario_id),
                  agente_id: parseInt(id)
                }
              },
              data: {
                activo: true,
                asignado_por_id: req.user.id
              },
              include: {
                usuario: {
                  select: { id: true, nombre: true, email: true }
                }
              }
            });
          }
          throw error;
        }
      })
    );

    res.json({
      success: true,
      asignaciones,
      message: `Agente asignado a ${usuarios_ids.length} usuario(s)`
    });
  } catch (error) {
    console.error('Error asignando agente:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// DELETE /api/agentes/:id/desasignar/:usuario_id - Desasignar agente (solo admin)
router.delete('/:id/desasignar/:usuario_id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id, usuario_id } = req.params;

    await prisma.usuarioAgente.update({
      where: {
        usuario_id_agente_id: {
          usuario_id: parseInt(usuario_id),
          agente_id: parseInt(id)
        }
      },
      data: {
        activo: false
      }
    });

    res.json({
      success: true,
      message: 'Agente desasignado correctamente'
    });
  } catch (error) {
    console.error('Error desasignando agente:', error);
    
    if (error.code === 'P2025') {
      return res.status(404).json({
        error: 'Asignación no encontrada'
      });
    }

    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/agentes/models - Obtener modelos disponibles de Gemini
router.get('/models', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const availableModels = [
      // Gemini 2.5 Models (Latest)
      {
        id: 'gemini-2.5-pro',
        name: 'Gemini 2.5 Pro',
        description: 'Most powerful thinking model with maximum response accuracy',
        category: 'Latest',
        capabilities: ['Audio', 'Images', 'Video', 'Text', 'PDF']
      },
      {
        id: 'gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        description: 'Best price-performance with adaptive thinking',
        category: 'Latest',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      {
        id: 'gemini-2.5-flash-lite',
        name: 'Gemini 2.5 Flash-Lite',
        description: 'Most cost-efficient with high throughput',
        category: 'Latest',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      
      // Gemini 2.0 Models
      {
        id: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash',
        description: 'Next generation features, speed, and realtime streaming',
        category: 'Current',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      {
        id: 'gemini-2.0-flash-lite',
        name: 'Gemini 2.0 Flash-Lite',
        description: 'Cost efficiency and low latency',
        category: 'Current',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      
      // Experimental Models
      {
        id: 'gemini-2.0-flash-exp',
        name: 'Gemini 2.0 Flash (Experimental)',
        description: 'Experimental model with latest features',
        category: 'Experimental',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      
      // Gemini 1.5 Models (Legacy - still supported)
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        description: 'Complex reasoning tasks (Deprecated but functional)',
        category: 'Legacy',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        description: 'Fast and versatile performance (Deprecated but functional)',
        category: 'Legacy',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      {
        id: 'gemini-1.5-flash-8b',
        name: 'Gemini 1.5 Flash-8B',
        description: 'High volume and lower intelligence tasks (Deprecated)',
        category: 'Legacy',
        capabilities: ['Audio', 'Images', 'Video', 'Text']
      },
      
      // Classic Models
      {
        id: 'gemini-pro',
        name: 'Gemini Pro',
        description: 'Classic stable professional model',
        category: 'Classic',
        capabilities: ['Text']
      }
    ];

    res.json({
      success: true,
      models: availableModels
    });
  } catch (error) {
    console.error('Error obteniendo modelos:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
