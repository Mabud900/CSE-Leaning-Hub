import { Router, type IRouter } from "express";
import { db, resourcesTable, questionsTable, questionOptionsTable, topicsTable, subjectsTable, semestersTable, bookmarksTable } from "@workspace/db";
import { eq, ilike, or, and, count } from "drizzle-orm";
import { SearchQueryParams, SearchResponse } from "@workspace/api-zod";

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

router.get("/search", async (req, res): Promise<void> => {
  const query = SearchQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  const q = query.data.q;
  const resourceConditions = [
    eq(resourcesTable.status, "approved"),
    or(ilike(resourcesTable.title, `%${q}%`), ilike(resourcesTable.description ?? "", `%${q}%`)),
  ];
  if (query.data.type) resourceConditions.push(eq(resourcesTable.type, query.data.type));

  const questionConditions = [
    eq(questionsTable.status, "approved"),
    ilike(questionsTable.questionText, `%${q}%`),
  ];

  const resources = await db.select().from(resourcesTable).where(and(...resourceConditions)).limit(20);
  const questions = await db.select().from(questionsTable).where(and(...questionConditions)).limit(20);

  let enrichedResources = await Promise.all(resources.map(enrichResource));
  let enrichedQuestions = await Promise.all(questions.map(enrichQuestion));

  if (query.data.subjectId) {
    enrichedResources = enrichedResources.filter((r) => r.subjectId === query.data.subjectId);
    enrichedQuestions = enrichedQuestions.filter((q) => q.subjectId === query.data.subjectId);
  }
  if (query.data.semesterId) {
    enrichedResources = enrichedResources.filter((r) => r.semesterId === query.data.semesterId);
  }

  res.json(SearchResponse.parse({
    resources: enrichedResources,
    questions: enrichedQuestions,
    total: enrichedResources.length + enrichedQuestions.length,
  }));
});

export default router;
