const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/dependencias - Listar todas las dependencias
router.get('/', verifyToken, async (req, res) => {
    try {
        const { activo = 'true', tipo = 'all' } = req.query;
        
        // Construir filtros
        const where = {};
        if (activo !== 'all') {
            where.activo = activo === 'true';
        }
        if (tipo !== 'all') {
            where.tipo = tipo;
        }

        const dependencias = await prisma.dependencia.findMany({
            where,
            include: {
                _count: {
                    select: { usuarios: true }
                }
            },
            orderBy: [
                { tipo: 'asc' },
                { nombre: 'asc' }
            ]
        });

        res.json({ dependencias });

    } catch (error) {
        console.error('Error obteniendo dependencias:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/dependencias/:id - Obtener dependencia por ID
router.get('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const dependencia = await prisma.dependencia.findUnique({
            where: { id: parseInt(id) },
            include: {
                usuarios: {
                    select: {
                        id: true,
                        nombre: true,
                        email: true,
                        tipo_usuario: {
                            select: { nombre: true }
                        }
                    }
                },
                _count: {
                    select: { usuarios: true }
                }
            }
        });

        if (!dependencia) {
            return res.status(404).json({ error: 'Dependencia no encontrada' });
        }

        res.json({ dependencia });

    } catch (error) {
        console.error('Error obteniendo dependencia:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/dependencias - Crear nueva dependencia (solo admin)
router.post('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { nombre, descripcion, tipo } = req.body;

        // Validaciones básicas
        if (!nombre || !tipo) {
            return res.status(400).json({
                error: 'Nombre y tipo son requeridos'
            });
        }

        // Verificar que el nombre no exista
        const existente = await prisma.dependencia.findUnique({
            where: { nombre: nombre.trim() }
        });

        if (existente) {
            return res.status(400).json({ error: 'Ya existe una dependencia con ese nombre' });
        }

        // Crear dependencia
        const nuevaDependencia = await prisma.dependencia.create({
            data: {
                nombre: nombre.trim(),
                descripcion: descripcion?.trim() || null,
                tipo: tipo.trim().toLowerCase()
            }
        });

        res.status(201).json({
            message: 'Dependencia creada exitosamente',
            dependencia: nuevaDependencia
        });

    } catch (error) {
        console.error('Error creando dependencia:', error);
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'Ya existe una dependencia con ese nombre' });
        }
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// PUT /api/dependencias/:id - Actualizar dependencia (solo admin)
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, tipo, activo } = req.body;

        // Verificar que la dependencia existe
        const dependenciaExistente = await prisma.dependencia.findUnique({
            where: { id: parseInt(id) }
        });

        if (!dependenciaExistente) {
            return res.status(404).json({ error: 'Dependencia no encontrada' });
        }

        // Preparar datos de actualización
        const updateData = {};
        if (nombre !== undefined) updateData.nombre = nombre.trim();
        if (descripcion !== undefined) updateData.descripcion = descripcion?.trim() || null;
        if (tipo !== undefined) updateData.tipo = tipo.trim().toLowerCase();
        if (activo !== undefined) updateData.activo = Boolean(activo);

        // Actualizar dependencia
        const dependenciaActualizada = await prisma.dependencia.update({
            where: { id: parseInt(id) },
            data: updateData,
            include: {
                _count: {
                    select: { usuarios: true }
                }
            }
        });

        res.json({
            message: 'Dependencia actualizada exitosamente',
            dependencia: dependenciaActualizada
        });

    } catch (error) {
        console.error('Error actualizando dependencia:', error);
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'Ya existe una dependencia con ese nombre' });
        }
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// DELETE /api/dependencias/:id - Eliminar dependencia (solo admin)
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que la dependencia existe
        const dependencia = await prisma.dependencia.findUnique({
            where: { id: parseInt(id) },
            include: {
                _count: {
                    select: { usuarios: true }
                }
            }
        });

        if (!dependencia) {
            return res.status(404).json({ error: 'Dependencia no encontrada' });
        }

        // Verificar que no tenga usuarios asignados
        if (dependencia._count.usuarios > 0) {
            return res.status(400).json({ 
                error: `No se puede eliminar la dependencia porque tiene ${dependencia._count.usuarios} usuario(s) asignado(s)` 
            });
        }

        // Eliminar dependencia
        await prisma.dependencia.delete({
            where: { id: parseInt(id) }
        });

        res.json({ message: 'Dependencia eliminada exitosamente' });

    } catch (error) {
        console.error('Error eliminando dependencia:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/dependencias/tipos/disponibles - Obtener tipos de dependencias disponibles
router.get('/tipos/disponibles', verifyToken, async (req, res) => {
    try {
        const tipos = [
            { value: 'facultad', label: 'Facultad' },
            { value: 'departamento', label: 'Departamento' },
            { value: 'centro', label: 'Centro' },
            { value: 'direccion', label: 'Dirección' },
            { value: 'instituto', label: 'Instituto' },
            { value: 'empresa', label: 'Empresa' },
            { value: 'otro', label: 'Otro' }
        ];

        res.json({ tipos });

    } catch (error) {
        console.error('Error obteniendo tipos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;