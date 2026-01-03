const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/users - Listar todos los usuarios (solo admin)
router.get('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10, tipo = 'all', activo = 'all' } = req.query;
        
        // Construir filtros
        const where = {};
        if (tipo !== 'all') {
            where.tipo_usuario = { nombre: tipo };
        }
        if (activo !== 'all') {
            where.activo = activo === 'true';
        }

        // Paginación
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const [usuarios, total] = await Promise.all([
            prisma.usuario.findMany({
                where,
                include: {
                    tipo_usuario: true,
                    dependencia: true
                },
                orderBy: { created_at: 'desc' },
                skip,
                take
            }),
            prisma.usuario.count({ where })
        ]);

        // Remover password de la respuesta
        const usuariosSinPassword = usuarios.map(usuario => {
            const { password: userPassword, ...usuarioSinPassword } = usuario;
            return usuarioSinPassword;
        });

        res.json({
            usuarios: usuariosSinPassword,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Error obteniendo usuarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/:id - Obtener usuario por ID (solo admin)
router.get('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const usuario = await prisma.usuario.findUnique({
            where: { id: parseInt(id) },
            include: {
                tipo_usuario: true,
                dependencia: true,
                agentes_asignados: {
                    where: { activo: true },
                    include: {
                        agente: {
                            select: { id: true, nombre: true, descripcion: true, avatar: true }
                        }
                    }
                }
            }
        });

        if (!usuario) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Remover password
        const { password: userPassword, ...usuarioSinPassword } = usuario;

        res.json({ usuario: usuarioSinPassword });

    } catch (error) {
        console.error('Error obteniendo usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/users - Crear nuevo usuario (solo admin)
router.post('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { 
            nombre, 
            email, 
            password, 
            tipo_usuario_id, 
            dependencia_id, // Cambio: usar dependencia_id
            semestre, // Nuevo: semestre para estudiantes
            grupo, // Nuevo: grupo para estudiantes
            agentes_asignados = [] // Nuevo: agentes a asignar
        } = req.body;

        // Validaciones básicas
        if (!nombre || !email || !password || !tipo_usuario_id) {
            return res.status(400).json({
                error: 'Nombre, email, contraseña y tipo de usuario son requeridos'
            });
        }

        // Verificar que el tipo de usuario existe
        const tipoUsuario = await prisma.tipoUsuario.findUnique({
            where: { id: parseInt(tipo_usuario_id) }
        });

        if (!tipoUsuario) {
            return res.status(400).json({ error: 'Tipo de usuario no válido' });
        }

        // Validaciones específicas para estudiantes
        if (tipoUsuario.nombre.toLowerCase() === 'estudiante' || tipoUsuario.nombre.toLowerCase() === 'alumno') {
            if (!semestre || !grupo) {
                return res.status(400).json({
                    error: 'Semestre y grupo son requeridos para estudiantes'
                });
            }

            // Validar semestre (debe ser número positivo)
            const semestreNum = parseInt(semestre);
            if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
                return res.status(400).json({
                    error: 'El semestre debe ser un número entre 1 y 12'
                });
            }

            // Validar grupo (debe ser una letra)
            if (!/^[A-Z]$/i.test(grupo)) {
                return res.status(400).json({
                    error: 'El grupo debe ser una sola letra (A, B, C, etc.)'
                });
            }
        }

        // Verificar que la dependencia existe (si se proporciona)
        if (dependencia_id) {
            const dependencia = await prisma.dependencia.findUnique({
                where: { id: parseInt(dependencia_id) }
            });

            if (!dependencia) {
                return res.status(400).json({ error: 'Dependencia no válida' });
            }
        }

        // Verificar email único
        const emailExists = await prisma.usuario.findUnique({
            where: { email: email.toLowerCase() }
        });

        if (emailExists) {
            return res.status(400).json({ error: 'El email ya está registrado' });
        }

        // Hash de la contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        // Preparar datos para crear usuario
        const userData = {
            nombre: nombre.trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            tipo_usuario_id: parseInt(tipo_usuario_id),
            dependencia_id: dependencia_id ? parseInt(dependencia_id) : null
        };

        // Agregar semestre y grupo solo si es estudiante
        if (tipoUsuario.nombre.toLowerCase() === 'estudiante' || tipoUsuario.nombre.toLowerCase() === 'alumno') {
            userData.semestre = parseInt(semestre);
            userData.grupo = grupo.toUpperCase();
        }

        // Crear usuario
        const nuevoUsuario = await prisma.usuario.create({
            data: userData,
            include: {
                tipo_usuario: true,
                dependencia: true // Incluir dependencia
            }
        });

        // Asignar agentes si se proporcionaron
        if (Array.isArray(agentes_asignados) && agentes_asignados.length > 0) {
            await Promise.all(
                agentes_asignados.map(async (agenteId) => {
                    try {
                        return await prisma.usuarioAgente.create({
                            data: {
                                usuario_id: nuevoUsuario.id,
                                agente_id: parseInt(agenteId),
                                asignado_por_id: req.user.id
                            }
                        });
                    } catch (error) {
                        console.warn(`Error asignando agente ${agenteId}:`, error.message);
                        return null;
                    }
                })
            );
        }

        // Respuesta sin contraseña
        const { password: userPassword, ...usuarioSinPassword } = nuevoUsuario;

        res.status(201).json({
            message: 'Usuario creado exitosamente',
            usuario: usuarioSinPassword
        });

    } catch (error) {
        console.error('Error creando usuario:', error);
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'Email ya registrado' });
        }
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// PUT /api/users/:id - Actualizar usuario (solo admin)
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            nombre,
            email,
            dependencia_id, // Cambio: usar dependencia_id
            semestre, // Nuevo: semestre para estudiantes
            grupo, // Nuevo: grupo para estudiantes
            activo,
            agentes_asignados // Nuevo: agentes a asignar
        } = req.body;

        // Verificar que el usuario existe
        const usuarioExistente = await prisma.usuario.findUnique({
            where: { id: parseInt(id) },
            include: { tipo_usuario: true }
        });

        if (!usuarioExistente) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // No permitir actualizar admins por seguridad
        if (usuarioExistente.tipo_usuario.nombre === 'admin' && req.user.id !== usuarioExistente.id) {
            return res.status(403).json({ error: 'No se puede modificar otro administrador' });
        }

        // Validaciones específicas para estudiantes
        const esEstudiante = usuarioExistente.tipo_usuario.nombre.toLowerCase() === 'estudiante' || 
                           usuarioExistente.tipo_usuario.nombre.toLowerCase() === 'alumno';

        if (esEstudiante) {
            // Si se proporcionan semestre o grupo, validarlos
            if (semestre !== undefined) {
                const semestreNum = parseInt(semestre);
                if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
                    return res.status(400).json({
                        error: 'El semestre debe ser un número entre 1 y 12'
                    });
                }
            }

            if (grupo !== undefined) {
                if (grupo && !/^[A-Z]$/i.test(grupo)) {
                    return res.status(400).json({
                        error: 'El grupo debe ser una sola letra (A, B, C, etc.)'
                    });
                }
            }
        }

        // Verificar que la dependencia existe (si se proporciona)
        if (dependencia_id) {
            const dependencia = await prisma.dependencia.findUnique({
                where: { id: parseInt(dependencia_id) }
            });

            if (!dependencia) {
                return res.status(400).json({ error: 'Dependencia no válida' });
            }
        }

        // Preparar datos de actualización
        const updateData = {};
        if (nombre !== undefined) updateData.nombre = nombre.trim();
        if (email !== undefined) updateData.email = email.toLowerCase().trim();
        if (dependencia_id !== undefined) updateData.dependencia_id = dependencia_id ? parseInt(dependencia_id) : null;
        if (activo !== undefined) updateData.activo = Boolean(activo);

        // Agregar campos de estudiante solo si es estudiante
        if (esEstudiante) {
            if (semestre !== undefined) {
                updateData.semestre = semestre ? parseInt(semestre) : null;
            }
            if (grupo !== undefined) {
                updateData.grupo = grupo ? grupo.toUpperCase() : null;
            }
        }

        // Actualizar usuario
        const usuarioActualizado = await prisma.usuario.update({
            where: { id: parseInt(id) },
            data: updateData,
            include: {
                tipo_usuario: true,
                dependencia: true // Incluir dependencia
            }
        });

        // Remover password de la respuesta
        const { password: userPassword, ...usuarioSinPassword } = usuarioActualizado;

        // Actualizar asignaciones de agentes si se proporcionaron
        if (Array.isArray(agentes_asignados)) {
            // Desactivar todas las asignaciones actuales
            await prisma.usuarioAgente.updateMany({
                where: { usuario_id: parseInt(id) },
                data: { activo: false }
            });

            // Crear/activar las nuevas asignaciones
            if (agentes_asignados.length > 0) {
                await Promise.all(
                    agentes_asignados.map(async (agenteId) => {
                        try {
                            // Intentar crear nueva asignación
                            return await prisma.usuarioAgente.upsert({
                                where: {
                                    usuario_id_agente_id: {
                                        usuario_id: parseInt(id),
                                        agente_id: parseInt(agenteId)
                                    }
                                },
                                update: {
                                    activo: true,
                                    asignado_por_id: req.user.id
                                },
                                create: {
                                    usuario_id: parseInt(id),
                                    agente_id: parseInt(agenteId),
                                    asignado_por_id: req.user.id
                                }
                            });
                        } catch (error) {
                            console.warn(`Error asignando agente ${agenteId}:`, error.message);
                            return null;
                        }
                    })
                );
            }
        }

        res.json({
            message: 'Usuario actualizado exitosamente',
            usuario: usuarioSinPassword
        });

    } catch (error) {
        console.error('Error actualizando usuario:', error);
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'Email ya registrado' });
        }
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// DELETE /api/users/:id - Eliminar usuario (solo admin)
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que el usuario existe
        const usuario = await prisma.usuario.findUnique({
            where: { id: parseInt(id) },
            include: { tipo_usuario: true }
        });

        if (!usuario) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // No permitir eliminar admins
        if (usuario.tipo_usuario.nombre === 'admin') {
            return res.status(403).json({ error: 'No se puede eliminar un administrador' });
        }

        // No permitir eliminarse a sí mismo
        if (usuario.id === req.user.id) {
            return res.status(403).json({ error: 'No puedes eliminarte a ti mismo' });
        }

        // Eliminar registros relacionados que no tienen CASCADE
        await prisma.$transaction(async (tx) => {
            // Eliminar conversaciones del usuario (esto eliminará mensajes por CASCADE)
            await tx.conversacion.deleteMany({
                where: { usuario_id: parseInt(id) }
            });

            // Eliminar asignaciones de agentes donde es el asignador
            await tx.usuarioAgente.deleteMany({
                where: { asignado_por_id: parseInt(id) }
            });

            // Eliminar solicitudes de reset procesadas por este admin
            await tx.solicitudReset.updateMany({
                where: { admin_id: parseInt(id) },
                data: { admin_id: null }
            });

            // Finalmente eliminar el usuario (esto eliminará automáticamente por CASCADE):
            // - agentes_asignados (UsuarioAgente)
            // - usos_tokens
            // - limite_tokens
            // - solicitudes_reset
            // - password_reset_tokens
            await tx.usuario.delete({
                where: { id: parseInt(id) }
            });
        });

        res.json({ message: 'Usuario eliminado exitosamente' });

    } catch (error) {
        console.error('Error eliminando usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/tipos/disponibles - Obtener tipos de usuario disponibles
router.get('/tipos/disponibles', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const tipos = await prisma.tipoUsuario.findMany({
            where: { activo: true },
            select: {
                id: true,
                nombre: true,
                descripcion: true
            },
            orderBy: { nombre: 'asc' }
        });

        res.json({ tipos });

    } catch (error) {
        console.error('Error obteniendo tipos de usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/me/token-usage - Obtener uso de tokens del usuario actual
router.get('/me/token-usage', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Obtener límites del usuario específico
        const limiteTokens = await prisma.limiteTokens.findUnique({
            where: { usuario_id: userId },
            select: {
                limite_diario: true,
                limite_semanal: true,
                limite_mensual: true
            }
        });

        // Si no tiene límites específicos, crear límites por defecto basados en su tipo de usuario
        if (!limiteTokens) {
            const defaultLimits = {
                admin: { diario: 50000, semanal: 300000, mensual: 1000000 },
                maestro: { diario: 20000, semanal: 100000, mensual: 300000 },
                alumno: { diario: 5000, semanal: 25000, mensual: 75000 },
                cliente: { diario: 10000, semanal: 50000, mensual: 150000 }
            };
            
            const userType = req.user.tipo_usuario?.nombre || 'cliente';
            const limits = defaultLimits[userType] || defaultLimits.cliente;
            
            // Crear límites por defecto para el usuario
            await prisma.limiteTokens.create({
                data: {
                    usuario_id: userId,
                    limite_diario: limits.diario,
                    limite_semanal: limits.semanal,
                    limite_mensual: limits.mensual
                }
            });
        }

        // Calcular fechas para los períodos
        const ahora = new Date();
        const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
        const inicioSemana = new Date(inicioHoy);
        inicioSemana.setDate(inicioHoy.getDate() - inicioHoy.getDay()); // Lunes de esta semana
        const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

        // Obtener uso de tokens agregado por período
        const [usoHoy, usoSemana, usoMes] = await Promise.all([
            // Uso diario
            prisma.usoTokens.aggregate({
                where: {
                    usuario_id: userId,
                    fecha_uso: { gte: inicioHoy }
                },
                _sum: { tokens_total: true }
            }),
            // Uso semanal
            prisma.usoTokens.aggregate({
                where: {
                    usuario_id: userId,
                    fecha_uso: { gte: inicioSemana }
                },
                _sum: { tokens_total: true }
            }),
            // Uso mensual
            prisma.usoTokens.aggregate({
                where: {
                    usuario_id: userId,
                    fecha_uso: { gte: inicioMes }
                },
                _sum: { tokens_total: true }
            })
        ]);

        // Obtener los límites actualizados después de la creación si fue necesaria
        const finalLimits = limiteTokens || await prisma.limiteTokens.findUnique({
            where: { usuario_id: userId },
            select: {
                limite_diario: true,
                limite_semanal: true,
                limite_mensual: true
            }
        });

        res.json({
            usage: {
                daily: usoHoy._sum.tokens_total || 0,
                weekly: usoSemana._sum.tokens_total || 0,
                monthly: usoMes._sum.tokens_total || 0
            },
            limits: {
                daily: finalLimits?.limite_diario || 0,
                weekly: finalLimits?.limite_semanal || 0,
                monthly: finalLimits?.limite_mensual || 0
            }
        });

    } catch (error) {
        console.error('Error obteniendo uso de tokens:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/me/token-stats - Obtener estadísticas de tokens del usuario actual
router.get('/me/token-stats', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Obtener estadísticas de conversaciones y uso de tokens
        const [totalConversaciones, estadisticasTokens] = await Promise.all([
            // Contar conversaciones del usuario
            prisma.conversacion.count({
                where: { usuario_id: userId }
            }),
            // Obtener estadísticas de tokens
            prisma.usoTokens.aggregate({
                where: { usuario_id: userId },
                _sum: {
                    tokens_entrada: true,
                    tokens_salida: true,
                    tokens_total: true
                },
                _count: true
            })
        ]);

        const stats = {
            totalConversations: totalConversaciones,
            averageTokensPerConversation: totalConversaciones > 0 
                ? Math.round((estadisticasTokens._sum.tokens_total || 0) / totalConversaciones)
                : 0,
            totalInputTokens: estadisticasTokens._sum.tokens_entrada || 0,
            totalOutputTokens: estadisticasTokens._sum.tokens_salida || 0,
            totalTokensUsed: estadisticasTokens._sum.tokens_total || 0
        };

        res.json(stats);

    } catch (error) {
        console.error('Error obteniendo estadísticas de tokens:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/all/users-with-limits - Obtener todos los usuarios con sus límites (admin)
router.get('/all/users-with-limits', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const usuarios = await prisma.usuario.findMany({
            include: {
                tipo_usuario: {
                    select: {
                        id: true,
                        nombre: true,
                        descripcion: true
                    }
                },
                limite_tokens: {
                    select: {
                        limite_diario: true,
                        limite_semanal: true,
                        limite_mensual: true,
                        activo: true
                    }
                }
            },
            orderBy: { nombre: 'asc' }
        });

        // Asegurar que todos los usuarios tengan límites y calcular uso actual
        const usuariosConLimitesYUso = await Promise.all(usuarios.map(async (usuario) => {
            let limiteTokens = usuario.limite_tokens;
            
            if (!limiteTokens) {
                // Crear límites por defecto basados en el tipo de usuario
                const defaultLimits = {
                    admin: { diario: 50000, semanal: 300000, mensual: 1000000 },
                    maestro: { diario: 20000, semanal: 100000, mensual: 300000 },
                    alumno: { diario: 5000, semanal: 25000, mensual: 75000 },
                    cliente: { diario: 10000, semanal: 50000, mensual: 150000 }
                };
                
                const userType = usuario.tipo_usuario?.nombre || 'cliente';
                const limits = defaultLimits[userType] || defaultLimits.cliente;
                
                limiteTokens = await prisma.limiteTokens.create({
                    data: {
                        usuario_id: usuario.id,
                        limite_diario: limits.diario,
                        limite_semanal: limits.semanal,
                        limite_mensual: limits.mensual
                    }
                });
            }

            // Calcular rangos de fechas
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const weekStart = new Date(todayStart.getTime() - (todayStart.getDay() * 24 * 60 * 60 * 1000));
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

            // Calcular uso actual de tokens
            const [dailyUsage, weeklyUsage, monthlyUsage] = await Promise.all([
                // Uso diario
                prisma.usoTokens.aggregate({
                    where: {
                        usuario_id: usuario.id,
                        fecha_uso: {
                            gte: todayStart
                        }
                    },
                    _sum: {
                        tokens_total: true
                    }
                }),
                // Uso semanal
                prisma.usoTokens.aggregate({
                    where: {
                        usuario_id: usuario.id,
                        fecha_uso: {
                            gte: weekStart
                        }
                    },
                    _sum: {
                        tokens_total: true
                    }
                }),
                // Uso mensual
                prisma.usoTokens.aggregate({
                    where: {
                        usuario_id: usuario.id,
                        fecha_uso: {
                            gte: monthStart
                        }
                    },
                    _sum: {
                        tokens_total: true
                    }
                })
            ]);

            return {
                ...usuario,
                limite_tokens: limiteTokens,
                usage: {
                    daily: dailyUsage._sum.tokens_total || 0,
                    weekly: weeklyUsage._sum.tokens_total || 0,
                    monthly: monthlyUsage._sum.tokens_total || 0
                }
            };
        }));

        res.json({ users: usuariosConLimitesYUso });

    } catch (error) {
        console.error('Error obteniendo usuarios con límites:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// PUT /api/users/:id/token-limits - Actualizar límites de tokens de un usuario (admin)
router.put('/:id/token-limits', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { limite_diario, limite_semanal, limite_mensual } = req.body;

        // Verificar que el usuario existe
        const usuario = await prisma.usuario.findUnique({
            where: { id: parseInt(id) },
            include: { tipo_usuario: true }
        });

        if (!usuario) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Actualizar o crear límites para el usuario específico
        const limiteTokens = await prisma.limiteTokens.upsert({
            where: { usuario_id: parseInt(id) },
            update: {
                limite_diario: parseInt(limite_diario),
                limite_semanal: parseInt(limite_semanal),
                limite_mensual: parseInt(limite_mensual),
                updated_at: new Date()
            },
            create: {
                usuario_id: parseInt(id),
                limite_diario: parseInt(limite_diario),
                limite_semanal: parseInt(limite_semanal),
                limite_mensual: parseInt(limite_mensual)
            },
            include: {
                usuario: {
                    include: {
                        tipo_usuario: true
                    }
                }
            }
        });

        res.json({ 
            message: 'Límites de usuario actualizados correctamente',
            limiteTokens 
        });

    } catch (error) {
        console.error('Error actualizando límites de tokens:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/users/all/token-usage - Obtener uso de tokens de todos los usuarios (admin)
router.get('/all/token-usage', verifyToken, verifyAdmin, async (req, res) => {
    try {
        // Obtener todos los usuarios con sus límites individuales
        const usuarios = await prisma.usuario.findMany({
            include: {
                tipo_usuario: true,
                limite_tokens: true
            },
            orderBy: { nombre: 'asc' }
        });

        // Para cada usuario, calcular su uso actual de tokens
        const usuariosConUso = await Promise.all(
            usuarios.map(async (usuario) => {
                const ahora = new Date();
                const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
                const inicioSemana = new Date(inicioHoy);
                inicioSemana.setDate(inicioHoy.getDate() - inicioHoy.getDay());
                const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

                const [usoHoy, usoSemana, usoMes] = await Promise.all([
                    prisma.usoTokens.aggregate({
                        where: {
                            usuario_id: usuario.id,
                            fecha_uso: { gte: inicioHoy }
                        },
                        _sum: { tokens_total: true }
                    }),
                    prisma.usoTokens.aggregate({
                        where: {
                            usuario_id: usuario.id,
                            fecha_uso: { gte: inicioSemana }
                        },
                        _sum: { tokens_total: true }
                    }),
                    prisma.usoTokens.aggregate({
                        where: {
                            usuario_id: usuario.id,
                            fecha_uso: { gte: inicioMes }
                        },
                        _sum: { tokens_total: true }
                    })
                ]);

                // Si el usuario no tiene límites, crear límites por defecto
                let limites = usuario.limite_tokens;
                if (!limites) {
                    const defaultLimits = {
                        admin: { diario: 50000, semanal: 300000, mensual: 1000000 },
                        maestro: { diario: 20000, semanal: 100000, mensual: 300000 },
                        alumno: { diario: 5000, semanal: 25000, mensual: 75000 },
                        cliente: { diario: 10000, semanal: 50000, mensual: 150000 }
                    };
                    
                    const userType = usuario.tipo_usuario?.nombre || 'cliente';
                    const defaultLimitsForUser = defaultLimits[userType] || defaultLimits.cliente;
                    
                    limites = await prisma.limiteTokens.create({
                        data: {
                            usuario_id: usuario.id,
                            limite_diario: defaultLimitsForUser.diario,
                            limite_semanal: defaultLimitsForUser.semanal,
                            limite_mensual: defaultLimitsForUser.mensual
                        }
                    });
                }

                // Debug: log user data to see what's happening
                console.log(`Usuario ${usuario.nombre}: tipo_usuario_id=${usuario.tipo_usuario_id}, tipo_usuario=`, usuario.tipo_usuario);
                
                return {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    email: usuario.email,
                    tipo_usuario: usuario.tipo_usuario?.nombre || 'Sin tipo',
                    usage: {
                        daily: usoHoy._sum.tokens_total || 0,
                        weekly: usoSemana._sum.tokens_total || 0,
                        monthly: usoMes._sum.tokens_total || 0
                    },
                    limits: {
                        daily: limites.limite_diario,
                        weekly: limites.limite_semanal,
                        monthly: limites.limite_mensual
                    }
                };
            })
        );

        res.json({ users: usuariosConUso });

    } catch (error) {
        console.error('Error obteniendo uso de tokens de usuarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;