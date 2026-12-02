import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ message: "LocalChat Backend is running!" });
});

app.post("/api/chat", upload.single("image"), async (req, res) => {
  try {
    const messages = JSON.parse(req.body.messages || "[]");

    if (!messages.length) {
      return res.status(400).json({ error: "Message is required" });
    }

    const ollamaMessages = messages.map((m, i) => {
      const item = { role: m.role, content: m.content || "" };

      if (i === messages.length - 1 && req.file && m.role === "user") {
        item.images = [req.file.buffer.toString("base64")];
      }

      return item;
    });

    const response = await fetch(
      `${process.env.OLLAMA_URL}/api/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL,
          messages: ollamaMessages,
          stream: false
        })
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();

    res.json({
      reply: data.message.content
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Backend running on http://localhost:${process.env.PORT}`);
});
