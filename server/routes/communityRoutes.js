import express from "express";
import { auth } from "../middlewares/auth.js";
import { communityWriteLimit } from "../middlewares/limits.js";
import {
  addComment,
  deleteComment,
  editPost,
  getFeed,
  getPost,
  reportPost,
  toggleBookmark,
  toggleLike,
} from "../controllers/communityController.js";

const communityRouter = express.Router();

communityRouter.use(auth);
communityRouter.get("/posts", getFeed);
communityRouter.get("/posts/:id", getPost);
communityRouter.patch("/posts/:id", editPost);
communityRouter.post("/posts/:id/like", toggleLike);
communityRouter.post("/posts/:id/bookmark", toggleBookmark);
communityRouter.post("/posts/:id/comments", communityWriteLimit, addComment);
communityRouter.post("/posts/:id/report", communityWriteLimit, reportPost);
communityRouter.delete("/comments/:id", deleteComment);

export default communityRouter;
