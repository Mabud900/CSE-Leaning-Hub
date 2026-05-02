import { Router, type IRouter } from "express";
import { db, resourcesTable, questionsTable, subjectsTable, topicsTable, bookmarksTable } from "@workspace/db";
import { count, eq, desc } from "drizzle-orm";
import {
  GetStatsOverviewResponse,
  GetPopularResourcesQueryParams,
  GetPopularResourcesResponse,
  GetRecentResourcesQueryParams,
  GetRecentResourcesResponse,
  GetSubjectBreakdownResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichResource(r: typeof resourcesTable.$inferSelect) {
  const { topicsTable: tt, subjectsTable: st, semestersTable: smt } = await import("@workspace/db");
  const { eq: eqFn } = await import("drizzle-orm");
  let topicName: string | null = null;
  let subjectId: number | null = null;
  let subjectName: string | null = null;
  let semesterId: number | null = null;
  let semesterName: string | null = null;
  if (r.topicId) {
    const [topic] = await db.select().from(tt).where(eqFn(tt.id, r.topicId));
    if (topic) {
      topicName = topic.name;
      subjectId = topic.subjectId;
      const [subject] = await db.select().from(st).where(eqFn(st.id, topic.subjectId));
      if (subject) {
        subjectName = subject.name;
        semesterId = subject.semesterId;
        const [semester] = await db.select().from(smt).where(eqFn(smt.id, subject.semesterId));
        if (semester) semesterName = semester.name;
      }
    }
  }
  const [bcRow] = await db.select({ cnt: count() }).from(bookmarksTable).where(eqFn(bookmarksTable.resourceId, r.id));
  return { ...r, topicName, subjectId, subjectName, semesterId, semesterName, bookmarkCount: Number(bcRow?.cnt ?? 0), createdAt: r.createdAt.toISOString() };
}

router.get("/stats/overview", async (_req, res): Promise<void> => {
  const [trRow] = await db.select({ cnt: count() }).from(resourcesTable).where(eq(resourcesTable.status, "approved"));
  const [tqRow] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.status, "approved"));
  const [tsRow] = await db.select({ cnt: count() }).from(subjectsTable);
  const [ttRow] = await db.select({ cnt: count() }).from(topicsTable);
  const [prRow] = await db.select({ cnt: count() }).from(resourcesTable).where(eq(resourcesTable.status, "pending"));
  const [pqRow] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.status, "pending"));
  const [tbRow] = await db.select({ cnt: count() }).from(bookmarksTable);

  res.json(GetStatsOverviewResponse.parse({
    totalResources: Number(trRow?.cnt ?? 0),
    totalQuestions: Number(tqRow?.cnt ?? 0),
    totalSubjects: Number(tsRow?.cnt ?? 0),
    totalTopics: Number(ttRow?.cnt ?? 0),
    pendingReview: Number(prRow?.cnt ?? 0) + Number(pqRow?.cnt ?? 0),
    totalBookmarks: Number(tbRow?.cnt ?? 0),
  }));
});

router.get("/stats/popular-resources", async (req, res): Promise<void> => {
  const query = GetPopularResourcesQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }
  const limit = query.data.limit ?? 10;

  const bookmarkCounts = await db
    .select({ resourceId: bookmarksTable.resourceId, cnt: count() })
    .from(bookmarksTable)
    .groupBy(bookmarksTable.resourceId)
    .orderBy(desc(count()))
    .limit(limit);

  const resources = await Promise.all(
    bookmarkCounts.map(async (bc) => {
      const [r] = await db.select().from(resourcesTable).where(eq(resourcesTable.id, bc.resourceId));
      if (!r) return null;
      return enrichResource(r);
    })
  );

  const filtered = resources.filter(Boolean);
  if (filtered.length < limit) {
    const approved = await db.select().from(resourcesTable).where(eq(resourcesTable.status, "approved")).limit(limit);
    const enriched = await Promise.all(approved.map(enrichResource));
    const existing = new Set(filtered.map((r) => r!.id));
    for (const r of enriched) {
      if (!existing.has(r.id) && filtered.length < limit) { filtered.push(r); existing.add(r.id); }
    }
  }

  res.json(GetPopularResourcesResponse.parse(filtered));
});

router.get("/stats/recent-resources", async (req, res): Promise<void> => {
  const query = GetRecentResourcesQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }
  const limit = query.data.limit ?? 10;

  const resources = await db.select().from(resourcesTable)
    .where(eq(resourcesTable.status, "approved"))
    .orderBy(desc(resourcesTable.createdAt))
    .limit(limit);

  const enriched = await Promise.all(resources.map(enrichResource));
  res.json(GetRecentResourcesResponse.parse(enriched));
});

router.get("/stats/subject-breakdown", async (_req, res): Promise<void> => {
  const subjects = await db.select().from(subjectsTable);
  const result = await Promise.all(subjects.map(async (s) => {
    const topics = await db.select({ id: topicsTable.id }).from(topicsTable).where(eq(topicsTable.subjectId, s.id));
    const topicIds = topics.map((t) => t.id);
    let resourceCount = 0;
    let questionCount = 0;
    if (topicIds.length > 0) {
      for (const tid of topicIds) {
        const [rc] = await db.select({ cnt: count() }).from(resourcesTable).where(eq(resourcesTable.topicId, tid));
        const [qc] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.topicId, tid));
        resourceCount += Number(rc?.cnt ?? 0);
        questionCount += Number(qc?.cnt ?? 0);
      }
    }
    return { subjectId: s.id, subjectName: s.name, resourceCount, questionCount };
  }));
  res.json(GetSubjectBreakdownResponse.parse(result));
});

export default router;
