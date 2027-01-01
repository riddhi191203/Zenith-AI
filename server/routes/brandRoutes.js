import express from "express";
import { auth } from "../middlewares/auth.js";
import { aiIpLimit, aiUserLimit } from "../middlewares/limits.js";
import * as brands from "../controllers/brandController.js";

const brandRouter = express.Router();

brandRouter.use(auth);
brandRouter.get("/", brands.listBrands);
brandRouter.post("/", aiIpLimit, aiUserLimit, brands.createBrand);
brandRouter.get("/:id", brands.getBrand);
brandRouter.patch("/:id", brands.updateBrand);
brandRouter.delete("/:id", brands.deleteBrand);

export default brandRouter;
