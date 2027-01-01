import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import aiRouter from "./routes/aiRoutes.js";
import userRouter from "./routes/userRoutes.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import communityRouter from "./routes/communityRoutes.js";
import workflowRouter from "./routes/workflowRoutes.js";
import socialRouter from "./routes/socialRoutes.js";
import documentRouter from "./routes/documentRoutes.js";
import presentationRouter from "./routes/presentationRoutes.js";
import brandRouter from "./routes/brandRoutes.js";
import workspaceRouter from "./routes/workspaceRoutes.js";
import connectCloudinary from "./configs/cloudinary.js";
import { errorHandler, notFound } from "./utils/http.js";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");

const app = express();

await connectCloudinary();

const allowedOrigins = ["http://localhost:5173", process.env.CLIENT_URL?.replace(/\/+$/, "")].filter(Boolean);

// Behind Render's proxy: rate limits must see the visitor's IP, not the proxy's.
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
// Room for a long article in scripts that take several bytes a character.
app.use(express.json({ limit: "300kb" }));

app.get("/", (req, res) => res.send("Server is Live!"));

app.use("/api/auth", authRouter);
app.use("/api/ai", aiRouter);
app.use("/api/user", userRouter);
app.use("/api/projects", projectRouter);
app.use("/api/community", communityRouter);
app.use("/api/workflows", workflowRouter);
app.use("/api/social", socialRouter);
app.use("/api/documents", documentRouter);
app.use("/api/presentations", presentationRouter);
app.use("/api/brands", brandRouter);
app.use("/api/workspace", workspaceRouter);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => console.log("Server is running on port", PORT));
