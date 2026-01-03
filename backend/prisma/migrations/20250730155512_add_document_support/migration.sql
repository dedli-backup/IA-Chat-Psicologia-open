-- AlterTable
ALTER TABLE "agentes_ia" ADD COLUMN     "archivo_original" VARCHAR(255),
ADD COLUMN     "contexto_documentos" TEXT,
ADD COLUMN     "fecha_carga_archivo" TIMESTAMP(3),
ADD COLUMN     "tipo_archivo" VARCHAR(50),
ALTER COLUMN "modelo" SET DEFAULT 'gemini-2.5-flash';
