require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const connectDB = require("./config/db");
const scanRoutes = require("./routes/scan");

const app = express();
const server = http.createServer(app);

// --- Socket.io ---
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"],
  },
});

// Make io accessible in routes
app.set("io", io);

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Socket.io connection handling ---
io.on("connection", (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);

  // Join a scan-specific room to receive targeted events
  socket.on("scan:join", (scanId) => {
    socket.join(scanId);
    console.log(`[WS] ${socket.id} joined room: ${scanId}`);
  });

  socket.on("disconnect", () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

// --- Routes ---
app.use("/api", scanRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    name: "Outlaw.js — Command Bridge",
    status: "OPERATIONAL",
    version: "1.0.0",
  });
});

// --- Start ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`\n  ╔═══════════════════════════════════════╗`);
    console.log(`  ║   OUTLAW.JS — Command Bridge          ║`);
    console.log(`  ║   Port: ${PORT}                          ║`);
    console.log(`  ║   Status: OPERATIONAL                 ║`);
    console.log(`  ╚═══════════════════════════════════════╝\n`);
  });
});
