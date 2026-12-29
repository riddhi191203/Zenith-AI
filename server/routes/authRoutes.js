import express from "express";
import {
  changePassword,
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
  updateProfile,
} from "../controllers/authController.js";
import { auth } from "../middlewares/auth.js";
import { loginLimit, registerLimit, resetLimit } from "../middlewares/limits.js";

const authRouter = express.Router();

authRouter.post("/register", registerLimit, register);
authRouter.post("/login", loginLimit, login);
authRouter.post("/forgot-password", resetLimit, forgotPassword);
authRouter.post("/reset-password", resetLimit, resetPassword);
authRouter.get("/me", auth, me);
authRouter.patch("/profile", auth, updateProfile);
authRouter.post("/change-password", auth, loginLimit, changePassword);

export default authRouter;
