import express from "express";
import { auth } from "../middlewares/auth.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";
import * as workflows from "../controllers/workflowController.js";

const workflowRouter = express.Router();

workflowRouter.use(auth);
workflowRouter.get("/step-types", workflows.getStepTypes);
workflowRouter.get("/runs/:id", workflows.getRun);
workflowRouter.delete("/runs/:id", workflows.deleteRun);
workflowRouter.post("/runs/:id/steps/:position/run", aiIpLimit, aiUserLimit, workflows.executeStep);
workflowRouter.patch("/runs/:id/steps/:position", workflows.editStep);

workflowRouter.get("/", workflows.listWorkflows);
workflowRouter.post("/", workflows.createWorkflow);
workflowRouter.get("/:id", workflows.getWorkflow);
workflowRouter.patch("/:id", workflows.updateWorkflow);
workflowRouter.delete("/:id", workflows.deleteWorkflow);
workflowRouter.post("/:id/duplicate", workflows.duplicateWorkflow);
workflowRouter.get("/:id/runs", workflows.listRuns);
workflowRouter.post("/:id/runs", workflows.createRun);

export default workflowRouter;
