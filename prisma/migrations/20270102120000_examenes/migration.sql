-- Exámenes propios. Solo crea tablas nuevas: no cambia ni borra nada de lo existente.
-- CreateTable
CREATE TABLE "Exam" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "minutes" INTEGER NOT NULL,
    "ask" INTEGER,
    "questions" JSONB NOT NULL,
    "materialId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Exam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamTurn" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "code" VARCHAR(6) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "name" VARCHAR(80),
    "questions" JSONB,
    "answers" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "startedAt" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamTurn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Exam_materialId_idx" ON "Exam"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamTurn_code_key" ON "ExamTurn"("code");

-- CreateIndex
CREATE INDEX "ExamTurn_examId_idx" ON "ExamTurn"("examId");

-- AddForeignKey
ALTER TABLE "ExamTurn" ADD CONSTRAINT "ExamTurn_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "Exam" ADD CONSTRAINT "Exam_numeros_check" CHECK ("minutes" > 0 AND "ask" > 0);
