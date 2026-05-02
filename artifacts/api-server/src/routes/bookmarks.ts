import { Router, type IRouter } from "express";
import { db, bookmarksTable, resourcesTable, topicsTable, subjectsTable, semestersTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import {
  ListBookmarksResponse,
  AddBookmarkParams,
  RemoveBookmarkParams,
} from "@workspace/api-zod";

const SESSION_ID = "default-session";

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
  return {
    ...r,
    topicName,
    subjectId,
    subjectName,
    semesterId,
    semesterName,
    bookmarkCount: Number(bcRow?.cnt ?? 0),
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/bookmarks", async (req, res): Promise<void> => {
  const bms = await db.select().from(bookmarksTable).where(eq(bookmarksTable.sessionId, SESSION_ID)).orderBy(bookmarksTable.createdAt);
  const result = await Promise.all(bms.map(async (b) => {
    const [resource] = await db.select().from(resourcesTable).where(eq(resourcesTable.id, b.resourceId));
    const enriched = resource ? await enrichResource(resource) : null;
    return {
      ...b,
      resource: enriched,
      createdAt: b.createdAt.toISOString(),
    };
  }));
  res.json(ListBookmarksResponse.parse(result));
});

router.post("/bookmarks/:resourceId", async (req, res): Promise<void> => {
  const params = AddBookmarkParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [resource] = await db.select().from(resourcesTable).where(eq(resourcesTable.id, params.data.resourceId));
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  const existing = await db.select().from(bookmarksTable)
    .where(eq(bookmarksTable.sessionId, SESSION_ID))
    .then((rows) => rows.find((r) => r.resourceId === params.data.resourceId));

  if (existing) { res.status(409).json({ error: "Already bookmarked" }); return; }

  const [bm] = await db.insert(bookmarksTable).values({ sessionId: SESSION_ID, resourceId: params.data.resourceId }).returning();
  const enriched = await enrichResource(resource);
  res.status(201).json({ ...bm, resource: enriched, createdAt: bm.createdAt.toISOString() });
});

router.delete("/bookmarks/:resourceId", async (req, res): Promise<void> => {
  const params = RemoveBookmarkParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  await db.delete(bookmarksTable)
    .where(eq(bookmarksTable.sessionId, SESSION_ID));

  res.sendStatus(204);
});

export default router;
