import { Router, type IRouter } from "express";
import { db, resourcesTable, topicsTable, subjectsTable, semestersTable, bookmarksTable } from "@workspace/db";
import { count, eq, and, ilike, or } from "drizzle-orm";
import {
  ListResourcesQueryParams,
  ListResourcesResponse,
  GetResourceParams,
  GetResourceResponse,
  CreateResourceBody,
  UpdateResourceParams,
  UpdateResourceBody,
  UpdateResourceResponse,
  DeleteResourceParams,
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

router.get("/resources", async (req, res): Promise<void> => {
  const query = ListResourcesQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  const conditions = [];
  if (query.data.status) conditions.push(eq(resourcesTable.status, query.data.status));
  else conditions.push(eq(resourcesTable.status, "approved"));

  if (query.data.type) conditions.push(eq(resourcesTable.type, query.data.type));
  if (query.data.topicId) conditions.push(eq(resourcesTable.topicId, query.data.topicId));
  if (query.data.search) conditions.push(ilike(resourcesTable.title, `%${query.data.search}%`));

  const resources = conditions.length > 0
    ? await db.select().from(resourcesTable).where(and(...conditions)).orderBy(resourcesTable.createdAt)
    : await db.select().from(resourcesTable).orderBy(resourcesTable.createdAt);

  let filtered = resources;
  if (query.data.subjectId || query.data.semesterId) {
    const enriched = await Promise.all(resources.map(enrichResource));
    filtered = enriched.filter((r) => {
      if (query.data.subjectId && r.subjectId !== query.data.subjectId) return false;
      if (query.data.semesterId && r.semesterId !== query.data.semesterId) return false;
      return true;
    }) as typeof resources;
    res.json(ListResourcesResponse.parse(enriched));
    return;
  }

  const enriched = await Promise.all(filtered.map(enrichResource));
  res.json(ListResourcesResponse.parse(enriched));
});

router.post("/resources", async (req, res): Promise<void> => {
  const body = CreateResourceBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [resource] = await db.insert(resourcesTable).values({
    topicId: body.data.topicId ?? null,
    title: body.data.title,
    type: body.data.type,
    fileUrl: body.data.fileUrl ?? null,
    description: body.data.description ?? null,
    tags: body.data.tags ?? [],
    uploaderName: body.data.uploaderName ?? null,
    status: "pending",
  }).returning();

  const enriched = await enrichResource(resource);
  res.status(201).json(GetResourceResponse.parse(enriched));
});

router.get("/resources/:id", async (req, res): Promise<void> => {
  const params = GetResourceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [resource] = await db.select().from(resourcesTable).where(eq(resourcesTable.id, params.data.id));
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  const enriched = await enrichResource(resource);
  res.json(GetResourceResponse.parse(enriched));
});

router.patch("/resources/:id", async (req, res): Promise<void> => {
  const params = UpdateResourceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = UpdateResourceBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const updateData: Partial<typeof resourcesTable.$inferInsert> = {};
  if (body.data.title !== undefined) updateData.title = body.data.title;
  if (body.data.description !== undefined) updateData.description = body.data.description;
  if (body.data.tags !== undefined) updateData.tags = body.data.tags;
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.fileUrl !== undefined) updateData.fileUrl = body.data.fileUrl;

  const [resource] = await db.update(resourcesTable).set(updateData).where(eq(resourcesTable.id, params.data.id)).returning();
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  const enriched = await enrichResource(resource);
  res.json(UpdateResourceResponse.parse(enriched));
});

router.delete("/resources/:id", async (req, res): Promise<void> => {
  const params = DeleteResourceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [resource] = await db.delete(resourcesTable).where(eq(resourcesTable.id, params.data.id)).returning();
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  res.sendStatus(204);
});

export default router;
