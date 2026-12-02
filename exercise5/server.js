import express from "express";
import mysql from "mysql2/promise";
import ollama from "ollama";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static("public"));

const MODEL = process.env.OLLAMA_MODEL || "llama3.2:1b";
let db;

async function setupDatabase() {
 const config = {
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  port: 3306,
  ssl: undefined,
  allowPublicKeyRetrieval: true
};
  const connection = await mysql.createConnection(config);
  await connection.query("CREATE DATABASE IF NOT EXISTS moviemind");
  await connection.end();

  db = mysql.createPool({
    ...config,
    database: process.env.MYSQL_DATABASE || "moviemind",
    waitForConnections: true,
    connectionLimit: 5
  });

  await db.query(`
    CREATE TABLE IF NOT EXISTS movies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255),
      year INT,
      genre VARCHAR(100),
      rating DECIMAL(3,1),
      director VARCHAR(255),
      description TEXT
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150),
      email VARCHAR(190),
      age INT,
      favorite_genre VARCHAR(100)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      movie_id INT,
      user_id INT,
      rating DECIMAL(3,1),
      comment TEXT,
      date DATE
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS jokes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      category VARCHAR(100),
      joke_text TEXT,
      upvotes INT DEFAULT 0,
      downvotes INT DEFAULT 0
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      session_id VARCHAR(100),
      role VARCHAR(20),
      message TEXT
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS tool_usage (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tool_name VARCHAR(100),
      duration_ms INT,
      success BOOLEAN
    )
  `);

  console.log("MySQL connected. Tables ready.");
}

async function askAI(prompt) {
  const response = await ollama.chat({
    model: MODEL,
    messages: [{ role: "user", content: prompt }]
  });

  return response.message.content;
}

function getJSON(text) {
  const clean = text.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("AI response was not JSON");
  return JSON.parse(clean.slice(start, end + 1));
}

// TOOL 1: DATABASE CHAT
async function databaseTool(question) {
  const prompt = `
Convert this question into ONE MySQL SELECT query.

Tables:
movies(id,title,year,genre,rating,director,description)
users(id,name,email,age,favorite_genre)
reviews(id,movie_id,user_id,rating,comment,date)

Return JSON only:
{"sql":"SELECT ...","answer":"Short explanation"}

Only SELECT queries. Never modify data.
Question: ${question}
`;

  const result = getJSON(await askAI(prompt));
  const sql = String(result.sql || "").trim();

  if (!/^SELECT\b/i.test(sql) ||
      /;|\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE)\b/i.test(sql)) {
    throw new Error("Unsafe SQL query rejected.");
  }

  const tables = [...sql.matchAll(/\b(?:FROM|JOIN)\s+([a-z_]+)/gi)]
    .map(x => x[1].toLowerCase());

  if (!tables.length || tables.some(t =>
    !["movies", "users", "reviews"].includes(t))) {
    throw new Error("Unknown database table.");
  }

  const [rows] = await db.query(sql);

  return { answer: result.answer || "Database results", rows };
}

// TOOL 2: MOVIE TOOL
async function movieTool(title) {
  const [old] = await db.query(
    "SELECT * FROM movies WHERE title LIKE ? LIMIT 1",
    [`%${title}%`]
  );

  if (old.length) return { movie: old[0], cached: true };

  const prompt = `
Give information about the movie: ${title}.
Return JSON only:
{
"title":"Movie title",
"year":2010,
"genre":"Genre",
"rating":8.5,
"director":"Director",
"description":"Short plot"
}
Use null for unknown information.
`;

  const movie = getJSON(await askAI(prompt));
  if (!movie.title) throw new Error("Movie information unavailable.");

  const [saved] = await db.query(
    `INSERT INTO movies
    (title,year,genre,rating,director,description)
    VALUES (?,?,?,?,?,?)`,
    [
      movie.title,
      movie.year || null,
      movie.genre || null,
      movie.rating || null,
      movie.director || null,
      movie.description || null
    ]
  );

  return { movie: { ...movie, id: saved.insertId }, cached: false };
}

// TOOL 3: DAD JOKES
async function jokeTool(category) {
  const [old] = await db.query(
    "SELECT * FROM jokes WHERE category=? ORDER BY RAND() LIMIT 1",
    [category]
  );

  if (old.length) return { joke: old[0], cached: true };

  const joke = await askAI(
    `Write one short, clean and funny ${category} joke.`
  );

  const [saved] = await db.query(
    "INSERT INTO jokes(category,joke_text) VALUES(?,?)",
    [category, joke]
  );

  return {
    joke: { id: saved.insertId, category, joke_text: joke },
    cached: false
  };
}

// CHAT ROUTE
app.post("/api/chat", async (req, res) => {
  const start = Date.now();
  const { message } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ error: "Write a message first." });
  }

  try {
    const q = message.toLowerCase();
    let tool = "database";
    let result;

    if (/joke|funny|laugh/.test(q)) {
      tool = "jokes";
      const category = q.includes("program")
        ? "programming jokes"
        : q.includes("general") ? "general jokes" : "dad jokes";
      result = await jokeTool(category);

    } else if (/recommend|suggest/.test(q) && /movie|film/.test(q)) {
      tool = "database";
      result = await databaseTool(
        "Show me the top 10 movies ordered by rating"
      );

    } else if (/movie|film|inception|avatar|titanic/.test(q)) {
      tool = "movie";
      const title = message
        .replace(/tell me about|find|search|movie|film/gi, "")
        .trim();
      result = await movieTool(title);

    } else {
      result = await databaseTool(message);
    }

    await db.query(
      "INSERT INTO chat_history(session_id,role,message) VALUES(?,?,?)",
      ["guest", "user", message]
    );

    await db.query(
      "INSERT INTO tool_usage(tool_name,duration_ms,success) VALUES(?,?,?)",
      [tool, Date.now() - start, true]
    );

    res.json({ success: true, tool, result });

  } catch (error) {
    console.error(error.message);

    try {
      await db.query(
        "INSERT INTO tool_usage(tool_name,duration_ms,success) VALUES(?,?,?)",
        ["error", Date.now() - start, false]
      );
    } catch {}

    res.status(500).json({ error: error.message });
  }
});

// JOKE VOTING
app.post("/api/jokes/:id/vote", async (req, res) => {
  const { vote } = req.body;
  if (!["up", "down"].includes(vote)) {
    return res.status(400).json({ error: "Invalid vote" });
  }

  const column = vote === "up" ? "upvotes" : "downvotes";
  await db.query(
    `UPDATE jokes SET ${column}=${column}+1 WHERE id=?`,
    [req.params.id]
  );

  res.json({ success: true });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "MovieMind is running" });
});

async function start() {
  try {
    await setupDatabase();
    app.listen(process.env.PORT || 5000, () => {
      console.log("MovieMind: http://localhost:5000");
      console.log("Ollama model:", MODEL);
    });
  } catch (error) {
    console.error("Could not start:", error.message);
    process.exit(1);
  }
}

start();
