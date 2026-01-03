const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares de seguridad
app.use(helmet());

// CORS configuration for development
const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        // Define allowed origins
        const allowedOrigins = [
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://72.60.66.201:3000',  // Fixed port from 5000 to 3000
            process.env.FRONTEND_URL
        ];
        
        // In development, allow any localhost/127.0.0.1 origin
        if (process.env.NODE_ENV === 'development') {
            if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
                return callback(null, true);
            }
        }
        
        // Check if origin is in allowed list
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            console.log('❌ CORS blocked origin:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100000000,
    message: 'Demasiadas peticiones desde esta IP, intenta de nuevo más tarde.'
});
app.use('/api/', limiter);

// Middlewares básicos
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/dependencias', require('./routes/dependencias'));
app.use('/api/chat', require('./routes/chat')); // Nueva ruta para chat con IA
app.use('/api/agentes', require('./routes/agentes')); // Nueva ruta para gestión de agentes
app.use('/api/conversaciones', require('./routes/conversaciones')); // Nueva ruta para conversaciones
app.use('/api/admin', require('./routes/admin')); // Nueva ruta para administración de tokens
app.use('/api/password-reset', require('./routes/password-reset')); // Nueva ruta para reseteo de contraseñas

// Redirect root to frontend
app.get('/', (req, res) => {
    // Redirect to frontend instead of showing API info
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(frontendUrl);
});

// Health check endpoint (doesn't expose sensitive info)
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK' });
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    
    // Don't expose error details in production
    if (process.env.NODE_ENV === 'production') {
        res.status(500).json({ 
            error: 'Error interno del servidor'
        });
    } else {
        res.status(500).json({ 
            error: 'Algo salió mal en el servidor',
            details: err.message
        });
    }
});

// Ruta no encontrada
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    console.log(`📊 Ambiente: ${process.env.NODE_ENV}`);
    console.log(`🌐 URL: http://localhost:${PORT}`);
});

module.exports = app;