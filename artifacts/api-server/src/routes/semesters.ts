import { Router, type IRouter } from "express";
import { db, semestersTable, subjectsTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import { GetSemesterParams, ListSemestersResponse, GetSemesterResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/semesters", async (req, res): Promise<void> => {
  const semesters = await db.select().from(semestersTable).orderBy(semestersTable.orderIndex);
  const subjectCounts = await db
    .select({ semesterId: subjectsTable.semesterId, cnt: count() })
    .from(subjectsTable)
    .groupBy(subjectsTable.semesterId);
  const countMap = new Map(subjectCounts.map((r) => [r.semesterId, Number(r.cnt)]));
  const result = semesters.map((s) => ({ ...s, subjectCount: countMap.get(s.id) ?? 0 }));
  res.json(ListSemestersResponse.parse(result));
});

router.get("/semesters/:id", async (req, res): Promise<void> => {
  const params = GetSemesterParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [semester] = await db.select().from(semestersTable).where(eq(semestersTable.id, params.data.id));
  if (!semester) { res.status(404).json({ error: "Semester not found" }); return; }
  const [cntRow] = await db.select({ cnt: count() }).from(subjectsTable).where(eq(subjectsTable.semesterId, semester.id));
  res.json(GetSemesterResponse.parse({ ...semester, subjectCount: Number(cntRow?.cnt ?? 0) }));
});

export default router;
