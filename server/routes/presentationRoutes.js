import express from "express";
import { auth } from "../middlewares/auth.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";
import * as presentations from "../controllers/presentationController.js";

const presentationRouter = express.Router();

presentationRouter.use(auth);
presentationRouter.get("/", presentations.listPresentations);
presentationRouter.post("/", aiIpLimit, aiUserLimit, presentations.createPresentation);
presentationRouter.get("/:id", presentations.getPresentation);
presentationRouter.patch("/:id", presentations.updatePresentation);
presentationRouter.delete("/:id", presentations.deletePresentation);

export default presentationRouter;
