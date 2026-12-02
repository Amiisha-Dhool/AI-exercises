const express = require("express");
const cors = require("cors");
const path = require("path");

const chatRoutes = require("./routes/chatRoutes");
const searchRoutes = require("./routes/searchRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use(express.static(path.join(__dirname, "../frontend/public")));

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        name: "NEXORA AI",
        status: "Backend is running",
        model: process.env.OLLAMA_MODEL || "llama3.2:1b"
    });
});

app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);

app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/public/index.html"));
});

module.exports = app;
