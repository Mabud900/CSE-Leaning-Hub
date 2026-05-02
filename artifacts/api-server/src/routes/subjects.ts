import { Router, type IRouter } from "express";
import { db, subjectsTable, semestersTable, topicsTable, resourcesTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import {
  GetSubjectParams,
  ListSubjectsQueryParams,
  ListSubjectsResponse,
  GetSubjectResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/subjects", async (req, res): Promise<void> => {
  const query = ListSubjectsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  let subjects;
  if (query.data.semesterId) {
    subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.semesterId, query.data.semesterId)).orderBy(subjectsTable.name);
  } else {
    subjects = await db.select().from(subjectsTable).orderBy(subjectsTable.name);
  }

  const semesterRows = await db.select().from(semestersTable);
  const semesterMap = new Map(semesterRows.map((s) => [s.id, s.name]));

  const topicCounts = await db.select({ subjectId: topicsTable.subjectId, cnt: count() }).from(topicsTable).groupBy(topicsTable.subjectId);
  const topicCountMap = new Map(topicCounts.map((r) => [r.subjectId, Number(r.cnt)]));

  const result = await Promise.all(
    subjects.map(async (s) => {
      const [rcRow] = await db
        .select({ cnt: count() })
        .from(resourcesTable)
        .innerJoin(topicsTable, eq(resourcesTable.topicId, topicsTable.id))
        .where(eq(topicsTable.subjectId, s.id));
      return {
        ...s,
        semesterName: semesterMap.get(s.semesterId) ?? null,
        topicCount: topicCountMap.get(s.id) ?? 0,
        resourceCount: Number(rcRow?.cnt ?? 0),
      };
    })
  );

  res.json(ListSubjectsResponse.parse(result));
});

router.get("/subjects/:id", async (req, res): Promise<void> => {
  const params = GetSubjectParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, params.data.id));
  if (!subject) { res.status(404).json({ error: "Subject not found" }); return; }

  const [semester] = await db.select().from(semestersTable).where(eq(semestersTable.id, subject.semesterId));
  const [tcRow] = await db.select({ cnt: count() }).from(topicsTable).where(eq(topicsTable.subjectId, subject.id));
  const [rcRow] = await db
    .select({ cnt: count() })
    .from(resourcesTable)
    .innerJoin(topicsTable, eq(resourcesTable.topicId, topicsTable.id))
    .where(eq(topicsTable.subjectId, subject.id));

  res.json(GetSubjectResponse.parse({
    ...subject,
    semesterName: semester?.name ?? null,
    topicCount: Number(tcRow?.cnt ?? 0),
    resourceCount: Number(rcRow?.cnt ?? 0),
  }));
});

export default router;
