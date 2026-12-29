import express from "express";
import { auth } from "../middlewares/auth.js";
import { saveArticle, savePost, setPublish } from "../controllers/userController.js";

import { deleteCreation, getCreation, getHistory, getStats, renameCreation } from "../controllers/historyController.js";

const userRouter = express.Router();

userRouter.get('/history', auth, getHistory)
userRouter.get('/stats', auth, getStats)
userRouter.get('/creations/:id', auth, getCreation)
userRouter.patch('/creations/:id', auth, renameCreation)
userRouter.delete('/creations/:id', auth, deleteCreation)
userRouter.post('/save-post', auth, savePost)
userRouter.post('/save-article', auth, saveArticle)
userRouter.post('/set-publish', auth, setPublish)

export default userRouter;