-- Migration for token tracking system

-- First, migrate existing data safely
-- Step 1: Add password column with default value temporarily
ALTER TABLE "usuarios" ADD COLUMN "password" VARCHAR(255) DEFAULT 'temp_password';

-- Step 2: Update password from password_hash for existing users
UPDATE "usuarios" SET "password" = "password_hash";

-- Step 3: Now make password NOT NULL
ALTER TABLE "usuarios" ALTER COLUMN "password" SET NOT NULL;
ALTER TABLE "usuarios" ALTER COLUMN "password" DROP DEFAULT;

-- Step 4: Add agente_ia_id column with temporary default
ALTER TABLE "conversaciones" ADD COLUMN "agente_ia_id" INTEGER DEFAULT 1;

-- Step 5: Update agente_ia_id from agente_id for existing conversations
UPDATE "conversaciones" SET "agente_ia_id" = "agente_id";

-- Step 6: Now make agente_ia_id NOT NULL
ALTER TABLE "conversaciones" ALTER COLUMN "agente_ia_id" SET NOT NULL;
ALTER TABLE "conversaciones" ALTER COLUMN "agente_ia_id" DROP DEFAULT;

-- Drop old foreign keys before dropping columns
ALTER TABLE "conversaciones" DROP CONSTRAINT IF EXISTS "conversaciones_agente_id_fkey";
ALTER TABLE "conversaciones" DROP CONSTRAINT IF EXISTS "conversaciones_usuario_id_fkey";
ALTER TABLE "usuarios" DROP CONSTRAINT IF EXISTS "usuarios_creado_por_fkey";

-- Drop old indexes
DROP INDEX IF EXISTS "usuarios_matricula_key";

-- Now we can safely drop the old columns and update table structure
ALTER TABLE "conversaciones" 
DROP COLUMN IF EXISTS "activa",
DROP COLUMN IF EXISTS "agente_id",
ALTER COLUMN "titulo" SET DATA TYPE VARCHAR(255);

ALTER TABLE "usuarios" 
DROP COLUMN IF EXISTS "creado_por",
DROP COLUMN IF EXISTS "edad",
DROP COLUMN IF EXISTS "fecha_registro",
DROP COLUMN IF EXISTS "fecha_ultima_conexion",
DROP COLUMN IF EXISTS "genero",
DROP COLUMN IF EXISTS "matricula",
DROP COLUMN IF EXISTS "password_hash",
DROP COLUMN IF EXISTS "semestre",
DROP COLUMN IF EXISTS "updated_at",
ALTER COLUMN "nombre" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(255);

-- CreateTable
CREATE TABLE "limites_tokens" (
    "id" SERIAL NOT NULL,
    "tipo_usuario_id" INTEGER NOT NULL,
    "limite_diario" INTEGER NOT NULL DEFAULT 10000,
    "limite_semanal" INTEGER NOT NULL DEFAULT 50000,
    "limite_mensual" INTEGER NOT NULL DEFAULT 200000,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "limites_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uso_tokens" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "agente_id" INTEGER NOT NULL,
    "conversacion_id" INTEGER,
    "tokens_entrada" INTEGER NOT NULL DEFAULT 0,
    "tokens_salida" INTEGER NOT NULL DEFAULT 0,
    "tokens_total" INTEGER NOT NULL DEFAULT 0,
    "modelo_usado" VARCHAR(100) NOT NULL,
    "costo_estimado" DOUBLE PRECISION,
    "fecha_uso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uso_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "limites_tokens_tipo_usuario_id_key" ON "limites_tokens"("tipo_usuario_id");

-- CreateIndex
CREATE INDEX "uso_tokens_usuario_id_fecha_uso_idx" ON "uso_tokens"("usuario_id", "fecha_uso");

-- CreateIndex
CREATE INDEX "uso_tokens_usuario_id_agente_id_idx" ON "uso_tokens"("usuario_id", "agente_id");

-- AddForeignKey
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_agente_ia_id_fkey" FOREIGN KEY ("agente_ia_id") REFERENCES "agentes_ia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "limites_tokens" ADD CONSTRAINT "limites_tokens_tipo_usuario_id_fkey" FOREIGN KEY ("tipo_usuario_id") REFERENCES "tipos_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uso_tokens" ADD CONSTRAINT "uso_tokens_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uso_tokens" ADD CONSTRAINT "uso_tokens_agente_id_fkey" FOREIGN KEY ("agente_id") REFERENCES "agentes_ia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uso_tokens" ADD CONSTRAINT "uso_tokens_conversacion_id_fkey" FOREIGN KEY ("conversacion_id") REFERENCES "conversaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
