-- Migration to add semester and group fields for students
-- This allows students to be assigned to specific groups like 1A, 1B, 2A, 2B, etc.

-- Add semestre and grupo columns to usuarios table
ALTER TABLE "usuarios" ADD COLUMN "semestre" INTEGER;
ALTER TABLE "usuarios" ADD COLUMN "grupo" VARCHAR(1);

-- Add comment for documentation
COMMENT ON COLUMN "usuarios"."semestre" IS 'Número de semestre para estudiantes (1, 2, 3, etc.)';
COMMENT ON COLUMN "usuarios"."grupo" IS 'Letra del grupo para estudiantes (A, B, C, etc.)';
