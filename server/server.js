import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import dns from "dns";

dns.setServers([
    '1.1.1.1',
    '8.8.8.8'
])
    
const app = express();

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be set in production");
}

app.set("trust proxy", 1);

connectDB();

const allowedOrigins = (process.env.ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));


app.get("/", (_req, res)=> res.send("Server is running!"))
app.use('/api/auth', authRouter)
app.use("/api/projects", projectRouter)

// Centralized error handling
app.use((err, _req, res, _next)=>{
    console.error(`[Error] ${err.message}`);
    res.status(500).json({error: err.message})
})

const port = process.env.PORT || 3000;

app.listen(port, ()=>{
    console.log(`Server is running at http://localhost:${port}`);
})