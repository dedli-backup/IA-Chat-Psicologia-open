-- AlterTable
ALTER TABLE "dependencias" ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "agentes_ia" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "avatar" VARCHAR(10),
    "color" VARCHAR(20),
    "prompt_sistema" TEXT NOT NULL,
    "temperatura" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "max_tokens" INTEGER NOT NULL DEFAULT 1024,
    "top_p" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "top_k" INTEGER NOT NULL DEFAULT 40,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "publico" BOOLEAN NOT NULL DEFAULT false,
    "creado_por_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agentes_ia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario_agentes" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "agente_id" INTEGER NOT NULL,
    "asignado_por_id" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_agentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversaciones" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(100),
    "usuario_id" INTEGER NOT NULL,
    "agente_id" INTEGER NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mensajes" (
    "id" SERIAL NOT NULL,
    "contenido" TEXT NOT NULL,
    "tipo" VARCHAR(10) NOT NULL,
    "conversacion_id" INTEGER NOT NULL,
    "tokens_usados" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mensajes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_agentes_usuario_id_agente_id_key" ON "usuario_agentes"("usuario_id", "agente_id");

-- AddForeignKey
ALTER TABLE "agentes_ia" ADD CONSTRAINT "agentes_ia_creado_por_id_fkey" FOREIGN KEY ("creado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_agentes" ADD CONSTRAINT "usuario_agentes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_agentes" ADD CONSTRAINT "usuario_agentes_agente_id_fkey" FOREIGN KEY ("agente_id") REFERENCES "agentes_ia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_agentes" ADD CONSTRAINT "usuario_agentes_asignado_por_id_fkey" FOREIGN KEY ("asignado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_agente_id_fkey" FOREIGN KEY ("agente_id") REFERENCES "agentes_ia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_conversacion_id_fkey" FOREIGN KEY ("conversacion_id") REFERENCES "conversaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
