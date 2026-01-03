-- Crear tabla dependencias
CREATE TABLE IF NOT EXISTS "dependencias" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(200) NOT NULL UNIQUE,
    "descripcion" TEXT,
    "tipo" VARCHAR(50) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dependencias_pkey" PRIMARY KEY ("id")
);

-- Agregar columna dependencia_id a usuarios
ALTER TABLE "usuarios" 
ADD COLUMN IF NOT EXISTS "dependencia_id" INTEGER;

-- Crear foreign key
ALTER TABLE "usuarios" 
ADD CONSTRAINT "usuarios_dependencia_id_fkey" 
FOREIGN KEY ("dependencia_id") REFERENCES "dependencias"("id") 
ON DELETE SET NULL ON UPDATE CASCADE;