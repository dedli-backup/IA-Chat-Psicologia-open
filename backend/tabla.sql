-- Crear la base de datos
CREATE DATABASE chat_psicologia;

-- Usar la base de datos
\c chat_psicologia;

-- Tabla de tipos de usuario
CREATE TABLE tipos_usuario (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT,
    puede_crear_usuarios BOOLEAN DEFAULT false, -- Solo admin puede crear usuarios
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    tipo_usuario_id INTEGER NOT NULL REFERENCES tipos_usuario(id),
    
    -- Campos comunes (excepto admin)
    edad INTEGER CHECK (edad > 0 AND edad < 120),
    genero VARCHAR(20) CHECK (genero IN ('masculino', 'femenino', 'otro', 'prefiero_no_decir')),
    
    -- Campos específicos para alumnos
    matricula VARCHAR(50) UNIQUE, -- Solo para alumnos
    semestre INTEGER CHECK (semestre BETWEEN 1 AND 12), -- Solo para alumnos
    
    -- Campo específico para clientes
    empresa VARCHAR(100), -- Solo para clientes, opcional
    
    -- Campos de control
    activo BOOLEAN DEFAULT true,
    creado_por INTEGER REFERENCES usuarios(id), -- ID del admin que lo creó
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_ultima_conexion TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para optimizar consultas
CREATE INDEX idx_usuarios_email ON usuarios(email);
CREATE INDEX idx_usuarios_tipo ON usuarios(tipo_usuario_id);
CREATE INDEX idx_usuarios_matricula ON usuarios(matricula);
CREATE INDEX idx_usuarios_creado_por ON usuarios(creado_por);
CREATE INDEX idx_usuarios_activo ON usuarios(activo);
CREATE INDEX idx_tipos_usuario_nombre ON tipos_usuario(nombre);

-- Insertar tipos de usuario
INSERT INTO tipos_usuario (nombre, descripcion, puede_crear_usuarios) VALUES 
('admin', 'Administrador del sistema', true),
('alumno', 'Estudiante de psicología', false),
('maestro', 'Profesor/Maestro de psicología', false),
('cliente', 'Cliente externo', false);

-- Crear usuario administrador principal (cambiar password en producción)
INSERT INTO usuarios (nombre, email, password_hash, tipo_usuario_id) VALUES 
('Administrador Principal', 'admin@psicologia.edu', '$2b$10$ejemplo_hash_cambiar_en_produccion', 1);

--Ver tablas
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public';


        SELECT * FROM usuarios;
        SELECT * FROM tipos_usuario;

-- Actualizar la contraseña del admin (necesitas hashear la contraseña primero)
UPDATE usuarios 
SET password_hash = 'contra', 
    updated_at = CURRENT_TIMESTAMP 
WHERE email = 'admin@psicologia.edu';
