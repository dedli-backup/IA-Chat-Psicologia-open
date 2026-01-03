const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validar campos requeridos
        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contraseña son requeridos' });
        }

        // Buscar usuario
        const user = await prisma.usuario.findUnique({
            where: { email: email.toLowerCase() },
            select: {
                id: true,
                nombre: true,
                email: true,
                password: true,
                activo: true,
                dependencia_id: true,
                tipo_usuario_id: true,
                tipo_usuario: {
                    select: {
                        id: true,
                        nombre: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        if (!user.activo) {
            return res.status(401).json({ error: 'Usuario inactivo' });
        }

        // Verificar contraseña
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        // Generar token JWT
        const token = jwt.sign(
            { 
                userId: user.id, 
                email: user.email,
                tipo: user.tipo_usuario.nombre 
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        // Actualizar última conexión - comentado porque el campo fue removido en la migración
        // await prisma.usuario.update({
        //     where: { id: user.id },
        //     data: { fecha_ultima_conexion: new Date() }
        // });

        // Respuesta sin contraseña
        const { password: userPassword, ...userWithoutPassword } = user;

        res.json({
            message: 'Login exitoso',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res) => {
    try {
        const { password: userPassword, ...userWithoutPassword } = req.user;
        res.json({ user: userWithoutPassword });
    } catch (error) {
        console.error('Error obteniendo perfil:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;