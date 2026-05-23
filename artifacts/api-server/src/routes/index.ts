import { Router, type IRouter } from "express";
import healthRouter from "./health";
import previewRouter from "./preview";
import audioRouter from "./audio";

const router: IRouter = Router();

router.use(healthRouter);
router.use(previewRouter);
router.use(audioRouter);

export default router;
