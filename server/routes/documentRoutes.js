import express from "express";
import { documentUpload } from "../configs/multer.js";
import { auth } from "../middlewares/auth.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";
import * as documents from "../controllers/documentController.js";

const documentRouter = express.Router();

documentRouter.use(auth);
documentRouter.get("/", documents.listDocuments);
// Nothing is read from an upload until the limits have passed.
documentRouter.post("/", aiIpLimit, aiUserLimit, documentUpload, documents.uploadDocument);
documentRouter.get("/:id", documents.getDocument);
documentRouter.delete("/:id", documents.deleteDocument);
documentRouter.post("/:id/analyse", aiIpLimit, aiUserLimit, documents.analyseDocument);
documentRouter.post("/:id/ask", aiIpLimit, aiUserLimit, documents.askDocument);
documentRouter.post("/:id/compare", aiIpLimit, aiUserLimit, documents.compareDocuments);

export default documentRouter;
