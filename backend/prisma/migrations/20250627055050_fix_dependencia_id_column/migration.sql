/*
  Warnings:

  - You are about to drop the column `dependencia` on the `usuarios` table. All the data in the column will be lost.

*/
-- Primero crear la tabla dependencias si no existe
CREATE TABLE IF NOT EXISTS "dependencias" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(200) NOT NULL,
    "descripcion" TEXT,
    "tipo" VARCHAR(50) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dependencias_pkey" PRIMARY KEY ("id")
);

-- Crear índice único para nombre si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'dependencias_nombre_key') THEN
        CREATE UNIQUE INDEX "dependencias_nombre_key" ON "dependencias"("nombre");
    END IF;
END $$;

-- Eliminar la columna dependencia (TEXT) si existe
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'usuarios' AND column_name = 'dependencia') THEN
        ALTER TABLE "usuarios" DROP COLUMN "dependencia";
    END IF;
END $$;

-- Agregar la columna dependencia_id si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'usuarios' AND column_name = 'dependencia_id') THEN
        ALTER TABLE "usuarios" ADD COLUMN "dependencia_id" INTEGER;
    END IF;
END $$;

-- Crear foreign key si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'usuarios_dependencia_id_fkey') THEN
        ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_dependencia_id_fkey" FOREIGN KEY ("dependencia_id") REFERENCES "dependencias"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
