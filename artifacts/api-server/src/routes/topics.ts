import { Router, type IRouter } from "express";
import { db, topicsTable, subjectsTable, resourcesTable, questionsTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import {
  GetTopicParams,
  ListTopicsQueryParams,
  ListTopicsResponse,
  GetTopicResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/topics", async (req, res): Promise<void> => {
  const query = ListTopicsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  let topics;
  if (query.data.subjectId) {
    topics = await db.select().from(topicsTable).where(eq(topicsTable.subjectId, query.data.subjectId)).orderBy(topicsTable.orderIndex);
  } else {
    topics = await db.select().from(topicsTable).orderBy(topicsTable.orderIndex);
  }

  const subjectRows = await db.select().from(subjectsTable);
  const subjectMap = new Map(subjectRows.map((s) => [s.id, s.name]));

  const result = await Promise.all(
    topics.map(async (t) => {
      const [rcRow] = await db.select({ cnt: count() }).from(resourcesTable).where(eq(resourcesTable.topicId, t.id));
      const [qcRow] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.topicId, t.id));
      return {
        ...t,
        subjectName: subjectMap.get(t.subjectId) ?? null,
        resourceCount: Number(rcRow?.cnt ?? 0),
        questionCount: Number(qcRow?.cnt ?? 0),
      };
    })
  );

  res.json(ListTopicsResponse.parse(result));
});

router.get("/topics/:id", async (req, res): Promise<void> => {
  const params = GetTopicParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [topic] = await db.select().from(topicsTable).where(eq(topicsTable.id, params.data.id));
  if (!topic) { res.status(404).json({ error: "Topic not found" }); return; }

  const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, topic.subjectId));
  const [rcRow] = await db.select({ cnt: count() }).from(resourcesTable).where(eq(resourcesTable.topicId, topic.id));
  const [qcRow] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.topicId, topic.id));

  res.json(GetTopicResponse.parse({
    ...topic,
    subjectName: subject?.name ?? null,
    resourceCount: Number(rcRow?.cnt ?? 0),
    questionCount: Number(qcRow?.cnt ?? 0),
  }));
});

export default router;
