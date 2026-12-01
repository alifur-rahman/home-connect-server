

import dotenv from "dotenv";
import http from "http";
import mongoose from "mongoose";
import app from "./app";
import { startEscrowReleaseJob } from "./jobs/escrow-release.job";
import { initializeSocket } from "./socket";

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://shihab_db:shihab_db%4099@homeconnectcluster.2utr95m.mongodb.net/?retryWrites=true&w=majority&appName=homeconnectcluster";

if (!MONGO_URI) {
  throw new Error("MONGO_URI is not defined in environment variables");
}


const mongooseOptions: mongoose.ConnectOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};


const connectDB = async (): Promise<void> => {
  try {
    
    if (mongoose.connection.readyState === 1) {
      console.log("✅ MongoDB Already Connected");
      return;
    }

    
    if (mongoose.connection.readyState === 2) {
      console.log("⏳ MongoDB Connection in progress, waiting...");
      await new Promise((resolve) => {
        mongoose.connection.once("connected", resolve);
      });
      return;
    }

    
    await mongoose.connect(MONGO_URI, mongooseOptions);
    console.log("✅ MongoDB Connected Successfully");
    console.log(`📊 Database: ${mongoose.connection.db?.databaseName}`);
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
    
    if (process.env.NODE_ENV !== "production") {
      process.exit(1);
    }
    throw error;
  }
};


mongoose.connection.on("disconnected", () => {
  console.log("🔌 MongoDB disconnected");
});

mongoose.connection.on("error", (error) => {
  console.error("❌ MongoDB connection error:", error);
});


const server = http.createServer(app);


initializeSocket(server);


process.on("SIGINT", async () => {
  await mongoose.connection.close();
  console.log("🛑 MongoDB connection closed through app termination");
  server.close(() => {
    console.log("🛑 HTTP server closed");
    process.exit(0);
  });
});

process.on("SIGTERM", async () => {
  await mongoose.connection.close();
  console.log("🛑 MongoDB connection closed through SIGTERM");
  server.close(() => {
    console.log("🛑 HTTP server closed");
    process.exit(0);
  });
});


const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      console.log(`\n🚀 HomeConnect Server Started`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📍 HTTP Server: http://localhost:${PORT}`);
      console.log(`📚 API Docs: http://localhost:${PORT}/api-docs`);
      console.log(`🔌 Socket.io: Enabled`);
      console.log(`📱 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || "Not set"}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

      
      startEscrowReleaseJob();
      console.log(`⏰ Escrow release cron job started`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
