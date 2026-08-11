import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import morgan from "morgan";
import path from "path";

import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import registerRoutes from "./routes/index.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, process.env.CLIENT_URL || "http://localhost:5173");
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));
app.use("/uploads", express.static(path.resolve("uploads")));

app.get("/", (req, res) => res.json({ success: true, message: "HRMS API is running" }));
registerRoutes(app);
app.use(notFound);
app.use(errorHandler);

export default app;
