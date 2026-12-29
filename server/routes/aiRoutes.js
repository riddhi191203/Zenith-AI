import express from "express";
import { auth } from "../middlewares/auth.js";
import { enhancePrompt, generateArticle, generateBlogTitle, generateImage, generatePrompt, optimizePrompt, removeImageBackground, resumeReview, rewriteSection } from "../controllers/aiController.js";
import { imageUpload, resumeUpload } from "../configs/multer.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";

const aiRouter = express.Router();

// Order matters: nothing is read from an upload until the user is signed in and within limits.
aiRouter.use(aiIpLimit)

aiRouter.post('/generate-article', auth, aiUserLimit, generateArticle)
aiRouter.post('/generate-blog-title', auth, aiUserLimit, generateBlogTitle)
aiRouter.post('/generate-image', auth, aiUserLimit, generateImage)
aiRouter.post('/rewrite-section', auth, aiUserLimit, rewriteSection)
aiRouter.post('/enhance-prompt', auth, aiUserLimit, enhancePrompt)
aiRouter.post('/generate-prompt', auth, aiUserLimit, generatePrompt)
aiRouter.post('/optimize-prompt', auth, aiUserLimit, optimizePrompt)

aiRouter.post('/remove-image-background', auth, aiUserLimit, imageUpload, removeImageBackground)

aiRouter.post('/resume-review', auth, aiUserLimit, resumeUpload, resumeReview)

export default aiRouter
