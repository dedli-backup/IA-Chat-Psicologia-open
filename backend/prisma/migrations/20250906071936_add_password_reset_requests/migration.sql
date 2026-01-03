/*
  Warnings:

  - You are about to drop the column `tipo_usuario_id` on the `limites_tokens` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[usuario_id]` on the table `limites_tokens` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `usuario_id` to the `limites_tokens` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "limites_tokens" DROP CONSTRAINT "limites_tokens_tipo_usuario_id_fkey";

-- DropIndex
DROP INDEX "limites_tokens_tipo_usuario_id_key";

-- AlterTable
ALTER TABLE "limites_tokens" DROP COLUMN "tipo_usuario_id",
ADD COLUMN     "usuario_id" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "solicitudes_reset" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    "motivo" TEXT,
    "respuesta_admin" TEXT,
    "admin_id" INTEGER,
    "fecha_solicitud" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_procesada" TIMESTAMP(3),

    CONSTRAINT "solicitudes_reset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "limites_tokens_usuario_id_key" ON "limites_tokens"("usuario_id");

-- AddForeignKey
ALTER TABLE "limites_tokens" ADD CONSTRAINT "limites_tokens_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes_reset" ADD CONSTRAINT "solicitudes_reset_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes_reset" ADD CONSTRAINT "solicitudes_reset_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
