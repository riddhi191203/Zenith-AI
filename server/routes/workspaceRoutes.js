import express from "express";
import { auth } from "../middlewares/auth.js";
import * as workspace from "../controllers/workspaceController.js";

const workspaceRouter = express.Router();

workspaceRouter.use(auth);
workspaceRouter.get("/items", workspace.listWork);
workspaceRouter.put("/items/folder", workspace.moveItem);
workspaceRouter.get("/folders", workspace.listFolders);
workspaceRouter.post("/folders", workspace.createFolder);
workspaceRouter.patch("/folders/:id", workspace.renameFolder);
workspaceRouter.delete("/folders/:id", workspace.deleteFolder);

export default workspaceRouter;
