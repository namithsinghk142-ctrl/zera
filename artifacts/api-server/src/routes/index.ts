import { Router, type IRouter } from "express";
import healthRouter from "./health";
import previewRouter from "./preview";
import audioRouter from "./audio";
import searchRouter from "./search";
import dataRouter from "./data";
import userRouter from "./user";

const router: IRouter = Router();

router.use(healthRouter);
router.use(previewRouter);
router.use(audioRouter);
router.use(searchRouter);
router.use(dataRouter);
router.use(userRouter);

export default router;
