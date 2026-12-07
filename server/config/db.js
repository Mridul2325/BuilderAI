import mongoose from "mongoose";


export async function connectDB() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is not configured");
    }

    mongoose.connection.on("connected", () => {
        console.log("MongoDB connected");
    })
    await mongoose.connect(process.env.MONGODB_URI)
}