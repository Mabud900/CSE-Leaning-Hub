import { Router, type IRouter } from "express";
import healthRouter from "./health";
import semestersRouter from "./semesters";
import subjectsRouter from "./subjects";
import topicsRouter from "./topics";
import resourcesRouter from "./resources";
import questionsRouter from "./questions";
import bookmarksRouter from "./bookmarks";
import adminRouter from "./admin";
import searchRouter from "./search";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(semestersRouter);
router.use(subjectsRouter);
router.use(topicsRouter);
router.use(resourcesRouter);
router.use(questionsRouter);
router.use(bookmarksRouter);
router.use(adminRouter);
router.use(searchRouter);
router.use(statsRouter);

export default router;
