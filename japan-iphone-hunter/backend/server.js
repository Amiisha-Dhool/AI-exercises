import express from "express";
import cors from "cors";
import axios from "axios";
import * as cheerio from "cheerio";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const OLLAMA = "http://127.0.0.1:11434/api/chat";
const MODEL = process.env.OLLAMA_MODEL || "llama3.2:1b";

const stores = [
  {name:"IOSYS", domain:"iosys.co.jp"},
  {name:"Janpara", domain:"janpara.co.jp"},
  {name:"Mercari", domain:"jp.mercari.com"},
  {name:"Yahoo Auctions", domain:"auctions.yahoo.co.jp"},
  {name:"GEO", domain:"geo-online.co.jp"}
];

// Search Agent: search public web results for each Japanese marketplace.
async function searchAgent(model) {
  console.log("Agent 1: Searching Japanese marketplaces...");

  const tasks = stores.map(async store => {
    try {
      const query = `site:${store.domain} ${model} ?? SIM???`;
      const url = "https://html.duckduckgo.com/html/?q=" +
        encodeURIComponent(query);

      const response = await axios.get(url, {
        timeout: 15000,
        headers: {"User-Agent":"Mozilla/5.0"}
      });

      const $ = cheerio.load(response.data);
      const items = [];

      $(".result").each((i, el) => {
        if (items.length >= 5) return;

        const link = $(el).find(".result__a");
        const snippet = $(el).find(".result__snippet").text().trim();
        let href = link.attr("href");

        if (!href) return;

        try {
          const parsed = new URL(href, "https://duckduckgo.com");
          href = parsed.searchParams.get("uddg") || href;
        } catch {}

        if (!href.startsWith("http")) return;

        const title = link.text().trim();
        if (title) {
          items.push({
            store: store.name,
            title,
            url: href,
            description: snippet,
            price: snippet.match(/[¥?][\d,]+|[\d,]+?/)?.[0] || ""
          });
        }
      });

      return items;
    } catch (error) {
      console.log(`Search issue: ${store.name}: ${error.message}`);
      return [];
    }
  });

  const results = (await Promise.all(tasks)).flat();
  return results;
}

// Ollama agent: each agent has a separate responsibility.
async function askAgent(name, instruction, data) {
  console.log(`${name} is working...`);

  try {
    const response = await axios.post(OLLAMA, {
      model: MODEL,
      stream: false,
      messages: [
        {
          role: "system",
          content: instruction +
            " Use only the supplied research. Never invent prices, battery health, condition, or facts. If information is missing, say it is unknown. Answer in clear English."
        },
        {
          role: "user",
          content: JSON.stringify(data).slice(0, 18000)
        }
      ],
      options: {temperature:0.2}
    }, {timeout:180000});

    return response.data.message.content;
  } catch (error) {
    throw new Error(
      `Ollama error: ${error.response?.data?.error || error.message}. Check that Ollama is running and ${MODEL} is installed.`
    );
  }
}

app.get("/api/health", async (req,res) => {
  try {
    const r = await axios.get("http://127.0.0.1:11434/api/tags",{timeout:3000});
    const models = r.data.models || [];
    res.json({
      server:"online",
      ollama:"online",
      model:MODEL,
      installed:models.some(m=>m.name.startsWith(MODEL))
    });
  } catch {
    res.status(503).json({server:"online",ollama:"offline",model:MODEL});
  }
});

app.post("/api/search", async (req,res) => {
  try {
    const {model,budget,condition} = req.body;

    if (!model || !budget || Number(budget) <= 0) {
      return res.status(400).json({error:"Please provide a model and valid budget."});
    }

    console.log("\n================================");
    console.log("JAPAN IPHONE HUNTER AI STARTED");
    console.log("================================");

    // AGENT 1
    const products = await searchAgent(model);

    if (!products.length) {
      return res.status(404).json({
        error:"No search listings were returned. DuckDuckGo may be blocking automated searches. Try again later."
      });
    }

    // AGENT 2
    const reading = await askAgent(
      "Reader Agent",
      "You are a Japanese marketplace research reader. Extract the product model, listed price, seller/store, and available product details from search snippets. Distinguish unknown information from confirmed facts.",
      {model,products}
    );

    // AGENT 3
    const quality = await askAgent(
      "Quality Agent",
      "You are a used iPhone quality and fraud-risk analyst. Check available evidence for battery health, SIM-free status, network restrictions, activation lock, condition, warranty, and seller risk. Never claim these have been verified unless the source says so. Explain what the buyer must verify.",
      {model,condition,products,reading}
    );

    // AGENT 4
    const comparison = await askAgent(
      "Comparison Agent",
      "You are an iPhone price comparison specialist. Compare the supplied listings using only known information. Consider the budget in JPY, condition and risk. Recommend the most promising listing, but never claim it is the cheapest in Japan or guaranteed best unless evidence proves it.",
      {model,budget,condition,products,reading,quality}
    );

    console.log("All four agents completed.");

    res.json({
      model,
      budget,
      condition,
      products,
      analysis:[reading,quality],
      comparison
    });

  } catch(error) {
    console.error(error.message);
    res.status(500).json({error:error.message});
  }
});

app.listen(PORT, () => {
  console.log(`Japan iPhone Hunter Backend: http://localhost:${PORT}`);
  console.log(`Ollama model: ${MODEL}`);
});
