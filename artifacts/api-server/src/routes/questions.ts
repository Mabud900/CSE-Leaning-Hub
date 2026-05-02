import { Router, type IRouter } from "express";
import { db, questionsTable, questionOptionsTable, topicsTable, subjectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListQuestionsQueryParams,
  ListQuestionsResponse,
  GetQuestionParams,
  GetQuestionResponse,
  CreateQuestionBody,
  UpdateQuestionParams,
  UpdateQuestionBody,
  UpdateQuestionResponse,
  AttemptQuestionParams,
  AttemptQuestionBody,
  AttemptQuestionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichQuestion(q: typeof questionsTable.$inferSelect) {
  let topicName: string | null = null;
  let subjectId: number | null = null;
  let subjectName: string | null = null;

  if (q.topicId) {
    const [topic] = await db.select().from(topicsTable).where(eq(topicsTable.id, q.topicId));
    if (topic) {
      topicName = topic.name;
      subjectId = topic.subjectId;
      const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, topic.subjectId));
      if (subject) subjectName = subject.name;
    }
  }
  const options = await db.select().from(questionOptionsTable).where(eq(questionOptionsTable.questionId, q.id));
  return {
    ...q,
    topicName,
    subjectId,
    subjectName,
    options,
    createdAt: q.createdAt.toISOString(),
  };
}

router.get("/questions", async (req, res): Promise<void> => {
  const query = ListQuestionsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  const conditions = [];
  if (query.data.status) conditions.push(eq(questionsTable.status, query.data.status));
  else conditions.push(eq(questionsTable.status, "approved"));
  if (query.data.difficulty) conditions.push(eq(questionsTable.difficulty, query.data.difficulty));
  if (query.data.type) conditions.push(eq(questionsTable.questionType, query.data.type));
  if (query.data.topicId) conditions.push(eq(questionsTable.topicId, query.data.topicId));

  const questions = conditions.length > 0
    ? await db.select().from(questionsTable).where(and(...conditions)).orderBy(questionsTable.createdAt)
    : await db.select().from(questionsTable).orderBy(questionsTable.createdAt);

  const enriched = await Promise.all(questions.map(enrichQuestion));

  let filtered = enriched;
  if (query.data.subjectId) {
    filtered = enriched.filter((q) => q.subjectId === query.data.subjectId);
  }

  res.json(ListQuestionsResponse.parse(filtered));
});

router.post("/questions", async (req, res): Promise<void> => {
  const body = CreateQuestionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [question] = await db.insert(questionsTable).values({
    topicId: body.data.topicId ?? null,
    questionText: body.data.questionText,
    questionType: body.data.questionType,
    difficulty: body.data.difficulty,
    explanation: body.data.explanation ?? null,
    uploaderName: body.data.uploaderName ?? null,
    status: "pending",
  }).returning();

  if (body.data.options && body.data.options.length > 0) {
    await db.insert(questionOptionsTable).values(
      body.data.options.map((o) => ({ questionId: question.id, optionText: o.optionText, isCorrect: o.isCorrect }))
    );
  }

  const enriched = await enrichQuestion(question);
  res.status(201).json(GetQuestionResponse.parse(enriched));
});

router.get("/questions/:id", async (req, res): Promise<void> => {
  const params = GetQuestionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, params.data.id));
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }

  const enriched = await enrichQuestion(question);
  res.json(GetQuestionResponse.parse(enriched));
});

router.patch("/questions/:id", async (req, res): Promise<void> => {
  const params = UpdateQuestionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateQuestionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updateData: Partial<typeof questionsTable.$inferInsert> = {};
  if (body.data.questionText !== undefined) updateData.questionText = body.data.questionText;
  if (body.data.difficulty !== undefined) updateData.difficulty = body.data.difficulty;
  if (body.data.explanation !== undefined) updateData.explanation = body.data.explanation;
  if (body.data.status !== undefined) updateData.status = body.data.status;

  const [question] = await db.update(questionsTable).set(updateData).where(eq(questionsTable.id, params.data.id)).returning();
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }

  const enriched = await enrichQuestion(question);
  res.json(UpdateQuestionResponse.parse(enriched));
});

router.post("/questions/:id/attempt", async (req, res): Promise<void> => {
  const params = AttemptQuestionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = AttemptQuestionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, params.data.id));
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }

  const options = await db.select().from(questionOptionsTable).where(eq(questionOptionsTable.questionId, question.id));
  const correctOption = options.find((o) => o.isCorrect) ?? null;

  let isCorrect = false;
  if (body.data.selectedOptionId !== null && body.data.selectedOptionId !== undefined) {
    const selectedOpt = options.find((o) => o.id === body.data.selectedOptionId);
    isCorrect = selectedOpt?.isCorrect ?? false;
  } else if (body.data.selectedAnswer !== null && body.data.selectedAnswer !== undefined) {
    isCorrect = correctOption?.optionText?.toLowerCase() === body.data.selectedAnswer.toLowerCase();
  }

  res.json(AttemptQuestionResponse.parse({
    isCorrect,
    explanation: question.explanation,
    correctOptionId: correctOption?.id ?? null,
  }));
});

export default router;
