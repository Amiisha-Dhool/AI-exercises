
import ollama from "ollama";
import fs from "fs/promises";
import path from "path";
import { spawnSync } from "child_process";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const MODEL = "llama3.2:1b";
const OUTPUT_DIR = "./exports";

// Cost tracking: Ollama local = $0 API cost
let totalCost = 0;
let totalTime = 0;

const rl = readline.createInterface({ input, output });

// Create output folders
async function setup() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

// 1. CONTENT CREATION
async function createContent(topic) {
  console.log("\nGenerating content with Ollama...");

  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: `
Create a content package about: ${topic}

Include these sections:

ARTICLE:
Write an informative article.

SUMMARY:
Write a short summary.

SOCIAL POST:
Write an attractive social media post.

Use clear English and organize the sections properly.
`
        }
      ]
    });

    return response.message.content;

  } catch (error) {
    console.log("Ollama error. Using fallback content.");

    return `
ARTICLE:
Information about ${topic}.

SUMMARY:
This content discusses ${topic}.

SOCIAL POST:
Discover more about ${topic} today!
`;
  }
}

// 2. VISUAL DESIGN (SVG templates)
function escapeXML(text) {
  return text.replace(/[<>&'"]/g, char => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;"
  })[char]);
}

async function createVisuals(topic, folder) {
  console.log("Creating header and thumbnail...");

  const safeTopic = escapeXML(topic);

  const header = `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="1200" height="400">
    <rect width="100%" height="100%" fill="#172554"/>
    <text x="50%" y="50%" fill="white"
      font-size="55" text-anchor="middle">
      ${safeTopic}
    </text>
    <text x="50%" y="70%" fill="#93c5fd"
      font-size="25" text-anchor="middle">
      Created with Ollama
    </text>
  </svg>`;

  const thumbnail = `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="600" height="400">
    <rect width="100%" height="100%" fill="#312e81"/>
    <text x="50%" y="50%" fill="white"
      font-size="35" text-anchor="middle">
      ${safeTopic}
    </text>
  </svg>`;

  await fs.writeFile(path.join(folder, "header.svg"), header);
  await fs.writeFile(path.join(folder, "thumbnail.svg"), thumbnail);
}

// 3. AUDIO PRODUCTION
async function createAudio(text, folder, emotion) {
  console.log("Creating narration...");

  if (process.platform !== "win32") {
    console.log("Windows PowerShell TTS is not available.");
    return;
  }

  const cleanText = Buffer.from(text, "utf8").toString("base64");

  const rate = {
    normal: 0,
    happy: 2,
    sad: -2,
    angry: 3
  }[emotion] ?? 0;

  const audioPath = path.resolve(folder, "narration.wav");

  const psScript = `
    Add-Type -AssemblyName System.Speech

    $text = [Text.Encoding]::UTF8.GetString(
      [Convert]::FromBase64String("${cleanText}")
    )

    $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $speaker.Rate = ${rate}
    $speaker.Volume = 100

    $speaker.SetOutputToWaveFile("${audioPath.replace(/\\/g, "\\\\")}")
    $speaker.Speak($text)
    $speaker.Dispose()

    Write-Output "Audio saved"
  `;

  const encoded = Buffer
    .from(psScript, "utf16le")
    .toString("base64");

  const result = spawnSync(
    "powershell.exe",
    ["-NoProfile", "-EncodedCommand", encoded],
    { encoding: "utf8" }
  );

  if (result.status !== 0) {
    console.log("Audio generation failed:", result.stderr);
  } else {
    console.log("Audio saved: narration.wav");
  }
}

// 4. QUALITY CONTROL
function checkQuality(content) {
  if (!content || content.trim().length < 30) {
    console.log("Quality check failed: content is too short.");
    return false;
  }

  console.log("Quality check passed.");
  return true;
}

// 5. EXPORT SYSTEM
async function exportContent(topic, content, emotion) {
  const folderName = topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50) || "content";

  const folder = path.join(
    OUTPUT_DIR,
    `${folderName}-${Date.now()}`
  );

  await fs.mkdir(folder, { recursive: true });

  await fs.writeFile(
    path.join(folder, "content.md"),
    content,
    "utf8"
  );

  await createVisuals(topic, folder);
  await createAudio(content, folder, emotion);

  const metadata = {
    topic,
    model: MODEL,
    provider: "Ollama local",
    apiCost: 0,
    emotion,
    createdAt: new Date().toISOString()
  };

  await fs.writeFile(
    path.join(folder, "metadata.json"),
    JSON.stringify(metadata, null, 2)
  );

  console.log("Export completed:", folder);
}

// 6. PERFORMANCE MONITORING + BATCH PROCESSING
async function processTopic(topic, emotion) {
  const start = Date.now();

  console.log("\n==============================");
  console.log("Processing:", topic);
  console.log("==============================");

  const content = await createContent(topic);

  if (!checkQuality(content)) {
    console.log("Skipping export.");
    return;
  }

  await exportContent(topic, content, emotion);

  const duration = (Date.now() - start) / 1000;

  totalTime += duration;
  totalCost += 0;

  console.log(`Processing time: ${duration.toFixed(2)} seconds`);
  console.log("API cost: $0.00");
}

// MAIN APPLICATION
async function main() {
  try {
    await setup();

    console.log("\n===== OLLAMA CONTENT SUITE =====");

    const topics = await rl.question(
      "\nEnter topics (separate multiple topics using |): "
    );

    const emotion = await rl.question(
      "Voice emotion (normal/happy/sad/angry): "
    );

    const topicList = topics
      .split("|")
      .map(topic => topic.trim())
      .filter(Boolean);

    if (topicList.length === 0) {
      console.log("Please enter at least one topic.");
      return;
    }

    // Batch processing
    for (const topic of topicList) {
      try {
        await processTopic(topic, emotion.toLowerCase());
      } catch (error) {
        console.log(`Error processing ${topic}:`, error.message);
      }
    }

    console.log("\n===== FINAL REPORT =====");
    console.log("Total topics:", topicList.length);
    console.log("Total time:", totalTime.toFixed(2), "seconds");
    console.log("Total API cost: $", totalCost.toFixed(2));
    console.log("Export location:", OUTPUT_DIR);

  } catch (error) {
    console.log("Application error:", error.message);
  } finally {
    rl.close();
  }
}

main();
