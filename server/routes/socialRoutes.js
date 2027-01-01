import express from "express";
import { auth } from "../middlewares/auth.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";
import * as social from "../controllers/socialController.js";

const socialRouter = express.Router();

socialRouter.use(auth);
socialRouter.post("/generate", aiIpLimit, aiUserLimit, social.generatePosts);
socialRouter.get("/drafts", social.listDrafts);
socialRouter.post("/drafts", social.createDraft);
socialRouter.get("/drafts/:id", social.getDraft);
socialRouter.patch("/drafts/:id", social.updateDraft);
socialRouter.delete("/drafts/:id", social.deleteDraft);

export default socialRouter;
