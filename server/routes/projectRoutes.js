import express from "express";
import { auth } from "../middlewares/auth.js";
import { createProject, deleteProject, getProject, listProjects, updateProject } from "../controllers/projectController.js";

const projectRouter = express.Router();

projectRouter.use(auth);
projectRouter.get("/", listProjects);
projectRouter.post("/", createProject);
projectRouter.get("/:id", getProject);
projectRouter.patch("/:id", updateProject);
projectRouter.delete("/:id", deleteProject);

export default projectRouter;
