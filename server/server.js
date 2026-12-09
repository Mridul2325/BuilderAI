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

connectDB();

app.use(cors({origin: process.env.ORIGINS.split(","), credentials: true}));
app.use(cookieParser());
app.use(express.json());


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