const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Middleware para verificar JWT
const verifyToken = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ error: 'No se proporcionó token de acceso' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Buscar usuario en la base de datos
        const user = await prisma.usuario.findUnique({
            where: { 
                id: decoded.userId,
                activo: true 
            },
            include: {
                tipo_usuario: true
            }
        });

        if (!user) {
            return res.status(401).json({ error: 'Token inválido o usuario inactivo' });
        }

        // Actualizar última conexión - comentado porque el campo fue removido en la migración
        // await prisma.usuario.update({
        //     where: { id: user.id },
        //     data: { fecha_ultima_conexion: new Date() }
        // });

        req.user = user;
        next();
    } catch (error) {
        console.error('Error en verificación de token:', error);
        res.status(401).json({ error: 'Token inválido' });
    }
};

// Middleware para verificar si es admin
const verifyAdmin = (req, res, next) => {
    if (req.user.tipo_usuario.nombre !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Se requieren permisos de administrador.' });
    }
    next();
};

module.exports = {
    verifyToken,
    verifyAdmin
};