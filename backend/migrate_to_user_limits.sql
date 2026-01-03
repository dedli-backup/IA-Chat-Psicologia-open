-- Migración para cambiar límites de tokens de tipo de usuario a usuario individual
-- Paso 1: Crear nueva tabla temporal con la estructura correcta

CREATE TABLE limites_tokens_new (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL,
    limite_diario INTEGER DEFAULT 10000,
    limite_semanal INTEGER DEFAULT 50000,
    limite_mensual INTEGER DEFAULT 200000,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- Paso 2: Migrar datos existentes
-- Para cada usuario, crear límites basados en su tipo de usuario actual
INSERT INTO limites_tokens_new (usuario_id, limite_diario, limite_semanal, limite_mensual, activo, created_at, updated_at)
SELECT 
    u.id as usuario_id,
    COALESCE(lt.limite_diario, 
        CASE 
            WHEN tu.nombre = 'admin' THEN 50000
            WHEN tu.nombre = 'maestro' THEN 20000
            WHEN tu.nombre = 'alumno' THEN 5000
            ELSE 10000
        END
    ) as limite_diario,
    COALESCE(lt.limite_semanal,
        CASE 
            WHEN tu.nombre = 'admin' THEN 300000
            WHEN tu.nombre = 'maestro' THEN 100000
            WHEN tu.nombre = 'alumno' THEN 25000
            ELSE 50000
        END
    ) as limite_semanal,
    COALESCE(lt.limite_mensual,
        CASE 
            WHEN tu.nombre = 'admin' THEN 1000000
            WHEN tu.nombre = 'maestro' THEN 300000
            WHEN tu.nombre = 'alumno' THEN 75000
            ELSE 150000
        END
    ) as limite_mensual,
    COALESCE(lt.activo, true) as activo,
    now() as created_at,
    now() as updated_at
FROM usuarios u
JOIN tipos_usuario tu ON u.tipo_usuario_id = tu.id
LEFT JOIN limites_tokens lt ON u.tipo_usuario_id = lt.tipo_usuario_id;

-- Paso 3: Eliminar tabla antigua y renombrar la nueva
DROP TABLE limites_tokens;
ALTER TABLE limites_tokens_new RENAME TO limites_tokens;

-- Paso 4: Agregar constraints
ALTER TABLE limites_tokens 
ADD CONSTRAINT fk_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
ADD CONSTRAINT unique_usuario_id UNIQUE (usuario_id);

-- Paso 5: Crear índices
CREATE INDEX idx_limites_tokens_usuario_id ON limites_tokens(usuario_id);
