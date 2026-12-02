
import ollama from "ollama";
import fs from "fs/promises";
import path from "path";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

    //   image generation

const rl = readline.createInterface({ input, output });

const MODEL = "llama3.2:1b";

const IMAGE_DIR = "./images";
const METADATA_FILE = "./metadata.json";

// Simulated image providers
const providers = ["GPT-image-1 (Demo)", "DALL-E 3 (Demo)"];

// Image sizes
const sizes = {
  square: { width: 1024, height: 1024 },
  landscape: { width: 1536, height: 1024 },
  portrait: { width: 1024, height: 1536 }
};

// Image styles
const styles = ["vivid", "natural"];

// =====================================
// 1. PROMPT ENHANCEMENT
// =====================================

const enhancePrompt = async (theme) => {
  console.log("\nEnhancing your prompt with Ollama...\n");

  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: "You are a professional image prompt engineer. Turn the user's theme into a detailed, descriptive image generation prompt. Return only the improved prompt."
        },
        {
          role: "user",
          content: theme
        }
      ]
    });

    const enhanced = response.message.content;

    console.log("Enhanced Prompt:");
    console.log(enhanced);

    return enhanced;

  } catch (error) {
    console.log("Ollama unavailable. Using a local prompt enhancement.");

    return `${theme}, highly detailed composition, beautiful lighting, professional digital artwork, rich visual details`;
  }
};

// =====================================
// 2. CREATE SVG IMAGE PLACEHOLDER
// =====================================

const escapeXml = (text) => {
  return text.replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  })[char]);
};

const createSVG = (prompt, size, style, provider) => {

  const { width, height } = sizes[size];

  const palettes = {
    vivid: ["#7C3AED", "#EC4899", "#06B6D4"],
    natural: ["#365C45", "#B5A77A", "#D9B99B"]
  };

  const colors = palettes[style];

  const safePrompt = escapeXml(prompt.slice(0, 110));
  const safeProvider = escapeXml(provider);

  return `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="${width}"
       height="${height}"
       viewBox="0 0 ${width} ${height}">

    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${colors[0]}"/>
        <stop offset="55%" stop-color="${colors[1]}"/>
        <stop offset="100%" stop-color="${colors[2]}"/>
      </linearGradient>
    </defs>

    <rect width="100%" height="100%" fill="url(#bg)"/>

    <circle cx="${width * 0.72}"
            cy="${height * 0.30}"
            r="${Math.min(width, height) * 0.18}"
            fill="#FFFFFF"
            opacity="0.22"/>

    <circle cx="${width * 0.25}"
            cy="${height * 0.72}"
            r="${Math.min(width, height) * 0.23}"
            fill="#FFFFFF"
            opacity="0.13"/>

    <path d="M0 ${height * 0.78}
             Q${width * 0.25} ${height * 0.50}
             ${width * 0.50} ${height * 0.78}
             T${width} ${height * 0.70}
             L${width} ${height}
             L0 ${height} Z"
          fill="#111827"
          opacity="0.35"/>

    <text x="50%" y="45%"
          font-size="${Math.min(width, height) * 0.055}"
          font-family="Arial"
          fill="white"
          text-anchor="middle"
          font-weight="bold">
      IMAGE PREVIEW
    </text>

    <text x="50%" y="52%"
          font-size="${Math.min(width, height) * 0.025}"
          font-family="Arial"
          fill="white"
          text-anchor="middle">
      ${safePrompt}
    </text>

    <text x="50%" y="90%"
          font-size="${Math.min(width, height) * 0.022}"
          font-family="Arial"
          fill="white"
          text-anchor="middle">
      ${safeProvider} | ${size} | ${style}
    </text>

  </svg>
  `;
};

// =====================================
// 3. IMAGE GENERATION SIMULATION
// =====================================

const generateImage = async (theme, prompt, provider, size, style) => {

  const dimensions = sizes[size];

  const timestamp = Date.now();

  const filename =
    `${timestamp}-${provider.split(" ")[0]}-${size}-${style}.svg`;

  const filepath = path.join(IMAGE_DIR, filename);

  console.log(`\nGenerating: ${provider}`);
  console.log(`Size: ${size}`);
  console.log(`Style: ${style}`);

  const svg = createSVG(prompt, size, style, provider);

  await fs.writeFile(filepath, svg, "utf8");

  const metadata = {
    id: filename,
    theme,
    enhancedPrompt: prompt,
    provider,
    size,
    width: dimensions.width,
    height: dimensions.height,
    style,
    format: "SVG",
    type: "SIMULATED PLACEHOLDER",
    estimatedCost: 0,
    createdAt: new Date().toISOString(),
    filepath
  };

  console.log("Image placeholder saved:", filepath);

  return metadata;
};

// =====================================
// 4. GENERATE ALL VARIATIONS
// =====================================

const generateVariations = async (theme, prompt) => {

  console.log("\nGenerating image variations...\n");

  const results = [];

  for (const provider of providers) {

    for (const size of Object.keys(sizes)) {

      for (const style of styles) {

        const image = await generateImage(
          theme,
          prompt,
          provider,
          size,
          style
        );

        results.push(image);
      }
    }
  }

  return results;
};

// =====================================
// 5. SAVE METADATA
// =====================================

const saveMetadata = async (newImages) => {

  let existingImages = [];

  try {
    existingImages = JSON.parse(
      await fs.readFile(METADATA_FILE, "utf8")
    );
  } catch {
    existingImages = [];
  }

  const updatedImages = [
    ...existingImages,
    ...newImages
  ];

  await fs.writeFile(
    METADATA_FILE,
    JSON.stringify(updatedImages, null, 2)
  );

  console.log("\nMetadata saved successfully!");
};

// =====================================
// 6. CREATE HTML GALLERY
// =====================================

const createGallery = async () => {

  let images = [];

  try {
    images = JSON.parse(
      await fs.readFile(METADATA_FILE, "utf8")
    );
  } catch {
    images = [];
  }

  const cards = images.map((image) => `
    <div class="card">
      <img src="${image.filepath}" alt="Demo image preview">

      <h3>${escapeXml(image.theme)}</h3>

      <p>Provider: ${escapeXml(image.provider)}</p>
      <p>Size: ${image.size}</p>
      <p>Dimensions: ${image.width} × ${image.height}</p>
      <p>Style: ${image.style}</p>
      <p>Format: ${image.format}</p>
      <p>Type: Simulated placeholder</p>
      <p>Demo cost: $0.00</p>
      <p>Created: ${image.createdAt}</p>
    </div>
  `).join("");

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Smart Image Generator Gallery</title>

    <style>
      body {
        margin: 0;
        padding: 30px;
        background: #111827;
        color: white;
        font-family: Arial, sans-serif;
      }

      h1 {
        text-align: center;
        margin-bottom: 10px;
      }

      .notice {
        text-align: center;
        color: #fbbf24;
        margin-bottom: 30px;
      }

      .gallery {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 25px;
      }

      .card {
        background: #1f2937;
        padding: 15px;
        border-radius: 12px;
        overflow: hidden;
      }

      .card img {
        width: 100%;
        border-radius: 8px;
      }

      .card p {
        color: #d1d5db;
        font-size: 13px;
        overflow-wrap: anywhere;
      }
    </style>
  </head>

  <body>

    <h1>Smart Image Generator</h1>

    <p class="notice">
      Demo Gallery - SVG placeholders, not AI-generated images
    </p>

    <div class="gallery">
      ${cards}
    </div>

  </body>
  </html>
  `;

  await fs.writeFile("gallery.html", html, "utf8");

  console.log("\nGallery created: gallery.html");
};

// =====================================
// 7. COST TRACKING
// =====================================

const trackCost = (images) => {

  const totalCost = images.reduce(
    (total, image) => total + image.estimatedCost,
    0
  );

  console.log("\n========== COST TRACKING ==========");
  console.log("Total images:", images.length);
  console.log("Demo estimated cost: $", totalCost.toFixed(2));
  console.log("Actual provider API charges: Not applicable");
  console.log("===================================\n");
};

// =====================================
// 8. MAIN APPLICATION
// =====================================

const main = async () => {

  try {

    await fs.mkdir(IMAGE_DIR, { recursive: true });

    console.log("\n==================================");
    console.log("      SMART IMAGE GENERATOR");
    console.log("==================================");

    console.log("\nThis is a local simulation demo.");

    // User input
    const theme = await rl.question(
      "\nEnter your image theme: "
    );

    if (!theme.trim()) {
      console.log("Please enter a theme.");
      return;
    }

    // Prompt enhancement
    const prompt = await enhancePrompt(theme);

    // Generate variations
    const images = await generateVariations(
      theme,
      prompt
    );

    // Save metadata
    await saveMetadata(images);

    // Cost tracking
    trackCost(images);

    // Create gallery
    await createGallery();

    console.log("\n==================================");
    console.log("       GENERATION COMPLETE");
    console.log("==================================");

    console.log("Total variations:", images.length);
    console.log("Saved folder:", IMAGE_DIR);
    console.log("Metadata:", METADATA_FILE);
    console.log("Gallery: gallery.html");

    console.log("\nOpen gallery.html in your browser.");

  } catch (error) {

    console.error("\nApplication Error:", error.message);

  } finally {

    rl.close();

  }
};

// Start application
main();
