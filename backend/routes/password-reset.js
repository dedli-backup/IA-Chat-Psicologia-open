const express = require('express');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const emailService = require('../utils/emailService');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/password-reset/request - Solicitar reseteo de contraseña
router.post('/request', async (req, res) => {
  try {
    const { email, motivo } = req.body;

    if (!email) {
      return res.status(400).json({ 
        error: 'El email es requerido' 
      });
    }

    // Verificar que el usuario exista
    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        tipo_usuario: true,
        dependencia: true
      }
    });

    if (!usuario) {
      return res.status(404).json({ 
        error: 'No se encontró una cuenta con ese email' 
      });
    }

    // Verificar si ya tiene una solicitud pendiente
    const solicitudExistente = await prisma.solicitudReset.findFirst({
      where: {
        usuario_id: usuario.id,
        estado: 'pendiente'
      }
    });

    if (solicitudExistente) {
      return res.status(400).json({ 
        error: 'Ya tienes una solicitud de reseteo pendiente. Por favor espera a que el administrador la procese.' 
      });
    }

    // Crear la solicitud de reseteo
    const solicitud = await prisma.solicitudReset.create({
      data: {
        usuario_id: usuario.id,
        email: email.toLowerCase(),
        motivo: motivo || 'Solicitud de reseteo de contraseña',
        estado: 'pendiente'
      },
      include: {
        usuario: {
          include: {
            tipo_usuario: true,
            dependencia: true
          }
        }
      }
    });

    console.log(`📧 Nueva solicitud de reseteo de contraseña de ${usuario.nombre} (${email})`);

    res.json({
      message: 'Solicitud de reseteo enviada correctamente. El administrador será notificado y procesará tu solicitud.',
      solicitud: {
        id: solicitud.id,
        fecha_solicitud: solicitud.fecha_solicitud,
        estado: solicitud.estado
      }
    });

  } catch (error) {
    console.error('Error creando solicitud de reseteo:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// GET /api/password-reset/pending - Obtener solicitudes pendientes (admin)
router.get('/pending', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const solicitudes = await prisma.solicitudReset.findMany({
      where: {
        estado: 'pendiente'
      },
      include: {
        usuario: {
          include: {
            tipo_usuario: true,
            dependencia: true
          }
        }
      },
      orderBy: {
        fecha_solicitud: 'desc'
      }
    });

    res.json({
      solicitudes,
      total: solicitudes.length
    });

  } catch (error) {
    console.error('Error obteniendo solicitudes pendientes:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// GET /api/password-reset/all - Obtener todas las solicitudes con filtros (admin)
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { estado, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (estado && estado !== 'all') {
      where.estado = estado;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [solicitudes, total] = await Promise.all([
      prisma.solicitudReset.findMany({
        where,
        include: {
          usuario: {
            include: {
              tipo_usuario: true,
              dependencia: true
            }
          },
          admin: {
            select: {
              id: true,
              nombre: true,
              email: true
            }
          }
        },
        orderBy: {
          fecha_solicitud: 'desc'
        },
        skip,
        take: parseInt(limit)
      }),
      prisma.solicitudReset.count({ where })
    ]);

    res.json({
      solicitudes,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });

  } catch (error) {
    console.error('Error obteniendo solicitudes:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// POST /api/password-reset/process - Procesar solicitud (aprobar/rechazar) (admin)
router.post('/process/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { accion, nueva_password, respuesta_admin } = req.body;
    const adminId = req.user.id;

    if (!['aprobar', 'rechazar'].includes(accion)) {
      return res.status(400).json({ 
        error: 'Acción inválida. Debe ser "aprobar" o "rechazar"' 
      });
    }

    if (accion === 'aprobar' && !nueva_password) {
      return res.status(400).json({ 
        error: 'La nueva contraseña es requerida para aprobar la solicitud' 
      });
    }

    // Obtener la solicitud
    const solicitud = await prisma.solicitudReset.findUnique({
      where: { id: parseInt(id) },
      include: {
        usuario: true
      }
    });

    if (!solicitud) {
      return res.status(404).json({ 
        error: 'Solicitud no encontrada' 
      });
    }

    if (solicitud.estado !== 'pendiente') {
      return res.status(400).json({ 
        error: 'Esta solicitud ya fue procesada' 
      });
    }

    const nuevoEstado = accion === 'aprobar' ? 'aprobada' : 'rechazada';

    // Si se aprueba, cambiar la contraseña del usuario
    if (accion === 'aprobar') {
      const hashedPassword = await bcrypt.hash(nueva_password, 10);
      
      await prisma.usuario.update({
        where: { id: solicitud.usuario_id },
        data: { password: hashedPassword }
      });
    }

    // Actualizar la solicitud
    const solicitudActualizada = await prisma.solicitudReset.update({
      where: { id: parseInt(id) },
      data: {
        estado: nuevoEstado,
        admin_id: adminId,
        respuesta_admin: respuesta_admin,
        fecha_procesada: new Date()
      },
      include: {
        usuario: {
          include: {
            tipo_usuario: true,
            dependencia: true
          }
        },
        admin: {
          select: {
            id: true,
            nombre: true,
            email: true
          }
        }
      }
    });

    console.log(`🔐 Solicitud de reseteo ${nuevoEstado} para ${solicitud.usuario.nombre} por admin ${req.user.nombre}`);

    res.json({
      message: `Solicitud ${nuevoEstado} correctamente`,
      solicitud: solicitudActualizada
    });

  } catch (error) {
    console.error('Error procesando solicitud:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// GET /api/password-reset/stats - Estadísticas de solicitudes (admin)
router.get('/stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [pendientes, aprobadas, rechazadas, totalHoy] = await Promise.all([
      prisma.solicitudReset.count({ where: { estado: 'pendiente' } }),
      prisma.solicitudReset.count({ where: { estado: 'aprobada' } }),
      prisma.solicitudReset.count({ where: { estado: 'rechazada' } }),
      prisma.solicitudReset.count({
        where: {
          fecha_solicitud: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      })
    ]);

    res.json({
      pendientes,
      aprobadas,
      rechazadas,
      total_hoy: totalHoy,
      total: pendientes + aprobadas + rechazadas
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// ==================== NUEVO SISTEMA AUTOMÁTICO ====================

// POST /api/password-reset/send-email - Nuevo sistema: Envía email automáticamente
router.post('/send-email', async (req, res) => {
  try {
    console.log('🔄 Iniciando proceso de reseteo de contraseña');
    const { email } = req.body;
    console.log('📧 Email solicitado:', email);

    if (!email) {
      console.log('❌ Email no proporcionado');
      return res.status(400).json({ 
        error: 'El email es requerido' 
      });
    }

    // Verificar que el usuario exista
    console.log('🔍 Buscando usuario en la base de datos...');
    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        tipo_usuario: true,
        dependencia: true
      }
    });

    if (!usuario) {
      console.log('❌ Usuario no encontrado:', email.toLowerCase());
      return res.status(404).json({ 
        error: 'No se encontró una cuenta con ese email' 
      });
    }

    console.log('✅ Usuario encontrado:', usuario.nombre, '(ID:', usuario.id, ')');

    // Verificar si ya tiene un token válido (no usado y no expirado)
    const tokenExistente = await prisma.passwordResetToken.findFirst({
      where: {
        usuario_id: usuario.id,
        usado: false,
        expires_at: {
          gt: new Date()
        }
      }
    });

    if (tokenExistente) {
      console.log('⚠️ Usuario ya tiene un token activo');
      return res.status(400).json({ 
        error: 'Ya tienes un enlace de reseteo activo. Revisa tu correo electrónico.' 
      });
    }

    // Invalidar tokens anteriores del usuario
    console.log('🔄 Invalidando tokens anteriores...');
    await prisma.passwordResetToken.updateMany({
      where: { usuario_id: usuario.id },
      data: { usado: true }
    });

    // Generar nuevo token único
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora
    console.log('🔑 Token generado:', resetToken.substring(0, 8) + '...');

    // Crear token en la base de datos
    console.log('💾 Guardando token en la base de datos...');
    await prisma.passwordResetToken.create({
      data: {
        usuario_id: usuario.id,
        email: email.toLowerCase(),
        token: resetToken,
        expires_at: expiresAt
      }
    });

    // Verificar configuración de email
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('❌ Variables de entorno de email no configuradas');
      console.log('EMAIL_USER:', process.env.EMAIL_USER ? 'Configurado' : 'No configurado');
      console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? 'Configurado' : 'No configurado');
      
      return res.status(500).json({ 
        error: 'El sistema de email no está configurado. Contacta al administrador.' 
      });
    }

    // Enviar email con el token
    console.log('📧 Intentando enviar email...');
    const emailResult = await emailService.sendPasswordResetEmail(
      usuario.email, 
      usuario.nombre, 
      resetToken
    );

    if (!emailResult.success) {
      console.error('❌ Error enviando email:', emailResult.error);
      return res.status(500).json({ 
        error: 'Error enviando el correo electrónico. Inténtalo más tarde.' 
      });
    }

    console.log(`✅ Token de reseteo enviado exitosamente a ${usuario.nombre} (${email})`);

    res.json({
      message: 'Te hemos enviado un enlace para restablecer tu contraseña. Revisa tu correo electrónico.',
      expires_in_minutes: 60
    });

  } catch (error) {
    console.error('❌ Error en /send-email:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// GET /api/password-reset/verify-token/:token - Verificar validez del token
router.get('/verify-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            email: true
          }
        }
      }
    });

    if (!resetToken) {
      return res.status(404).json({ 
        error: 'Token no válido' 
      });
    }

    if (resetToken.usado) {
      return res.status(400).json({ 
        error: 'Este enlace ya fue utilizado' 
      });
    }

    if (resetToken.expires_at < new Date()) {
      return res.status(400).json({ 
        error: 'Este enlace ha expirado' 
      });
    }

    res.json({
      valid: true,
      user: resetToken.usuario,
      expires_at: resetToken.expires_at
    });

  } catch (error) {
    console.error('Error verificando token:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

// POST /api/password-reset/change-password - Cambiar contraseña con token
router.post('/change-password', async (req, res) => {
  try {
    const { token, new_password, confirm_password } = req.body;

    if (!token || !new_password || !confirm_password) {
      return res.status(400).json({ 
        error: 'Token, nueva contraseña y confirmación son requeridos' 
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({ 
        error: 'Las contraseñas no coinciden' 
      });
    }

    if (new_password.length < 6) {
      return res.status(400).json({ 
        error: 'La contraseña debe tener al menos 6 caracteres' 
      });
    }

    // Verificar token
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: {
        usuario: true
      }
    });

    if (!resetToken) {
      return res.status(404).json({ 
        error: 'Token no válido' 
      });
    }

    if (resetToken.usado) {
      return res.status(400).json({ 
        error: 'Este enlace ya fue utilizado' 
      });
    }

    if (resetToken.expires_at < new Date()) {
      return res.status(400).json({ 
        error: 'Este enlace ha expirado' 
      });
    }

    // Cambiar contraseña del usuario
    const hashedPassword = await bcrypt.hash(new_password, 10);
    
    await prisma.usuario.update({
      where: { id: resetToken.usuario_id },
      data: { password: hashedPassword }
    });

    // Marcar el token como usado
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { 
        usado: true,
        used_at: new Date()
      }
    });

    // Enviar email de confirmación
    await emailService.sendPasswordChangedEmail(
      resetToken.usuario.email, 
      resetToken.usuario.nombre
    );

    console.log(`🔐 Contraseña cambiada exitosamente para ${resetToken.usuario.nombre}`);

    res.json({
      message: 'Contraseña cambiada exitosamente',
      user: {
        id: resetToken.usuario.id,
        nombre: resetToken.usuario.nombre,
        email: resetToken.usuario.email
      }
    });

  } catch (error) {
    console.error('Error cambiando contraseña:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor' 
    });
  }
});

module.exports = router;
