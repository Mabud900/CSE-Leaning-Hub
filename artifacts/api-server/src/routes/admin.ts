import { Router, type IRouter } from "express";
import { db, resourcesTable, questionsTable, questionOptionsTable, topicsTable, subjectsTable, semestersTable, bookmarksTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import {
  ListPendingResourcesResponse,
  ListPendingQuestionsResponse,
  ApproveResourceParams,
  ApproveResourceResponse,
  RejectResourceParams,
  RejectResourceResponse,
  ApproveQuestionParams,
  ApproveQuestionResponse,
  RejectQuestionParams,
  RejectQuestionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichResource(r: typeof resourcesTable.$inferSelect) {
  let topicName: string | null = null;
  let subjectId: number | null = null;
  let subjectName: string | null = null;
  let semesterId: number | null = null;
  let semesterName: string | null = null;

  if (r.topicId) {
    const [topic] = await db.select().from(topicsTable).where(eq(topicsTable.id, r.topicId));
    if (topic) {
      topicName = topic.name;
      subjectId = topic.subjectId;
      const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, topic.subjectId));
      if (subject) {
        subjectName = subject.name;
        semesterId = subject.semesterId;
        const [semester] = await db.select().from(semestersTable).where(eq(semestersTable.id, subject.semesterId));
        if (semester) semesterName = semester.name;
      }
    }
  }
  const [bcRow] = await db.select({ cnt: count() }).from(bookmarksTable).where(eq(bookmarksTable.resourceId, r.id));
  return { ...r, topicName, subjectId, subjectName, semesterId, semesterName, bookmarkCount: Number(bcRow?.cnt ?? 0), createdAt: r.createdAt.toISOString() };
}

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
  return { ...q, topicName, subjectId, subjectName, options, createdAt: q.createdAt.toISOString() };
}

router.get("/admin/pending-resources", async (_req, res): Promise<void> => {
  const resources = await db.select().from(resourcesTable).where(eq(resourcesTable.status, "pending")).orderBy(resourcesTable.createdAt);
  const enriched = await Promise.all(resources.map(enrichResource));
  res.json(ListPendingResourcesResponse.parse(enriched));
});

router.get("/admin/pending-questions", async (_req, res): Promise<void> => {
  const questions = await db.select().from(questionsTable).where(eq(questionsTable.status, "pending")).orderBy(questionsTable.createdAt);
  const enriched = await Promise.all(questions.map(enrichQuestion));
  res.json(ListPendingQuestionsResponse.parse(enriched));
});

router.post("/admin/resources/:id/approve", async (req, res): Promise<void> => {
  const params = ApproveResourceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [resource] = await db.update(resourcesTable).set({ status: "approved" }).where(eq(resourcesTable.id, params.data.id)).returning();
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }
  res.json(ApproveResourceResponse.parse(await enrichResource(resource)));
});

router.post("/admin/resources/:id/reject", async (req, res): Promise<void> => {
  const params = RejectResourceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [resource] = await db.update(resourcesTable).set({ status: "rejected" }).where(eq(resourcesTable.id, params.data.id)).returning();
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }
  res.json(RejectResourceResponse.parse(await enrichResource(resource)));
});

router.post("/admin/questions/:id/approve", async (req, res): Promise<void> => {
  const params = ApproveQuestionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [question] = await db.update(questionsTable).set({ status: "approved" }).where(eq(questionsTable.id, params.data.id)).returning();
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }
  res.json(ApproveQuestionResponse.parse(await enrichQuestion(question)));
});

router.post("/admin/questions/:id/reject", async (req, res): Promise<void> => {
  const params = RejectQuestionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [question] = await db.update(questionsTable).set({ status: "rejected" }).where(eq(questionsTable.id, params.data.id)).returning();
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }
  res.json(RejectQuestionResponse.parse(await enrichQuestion(question)));
});

export default router;
