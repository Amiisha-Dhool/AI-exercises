const { searchWikipedia } = require("../services/wikipediaService");
const { quickSearch } = require("../services/duckduckgoService");
const { getRandomJoke } = require("../services/jokeService");

async function wikipedia(req, res) {
    try {
        const query = String(req.query.q || "").trim();

        if (!query) {
            return res.status(400).json({ success: false, message: "Enter a search term." });
        }

        const results = await searchWikipedia(query);
        res.json({ success: true, results });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function webSearch(req, res) {
    try {
        const query = String(req.query.q || "").trim();

        if (!query) {
            return res.status(400).json({ success: false, message: "Enter a search term." });
        }

        const results = await quickSearch(query);
        res.json({ success: true, results });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function joke(req, res) {
    try {
        const result = await getRandomJoke();
        res.json({ success: true, joke: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = { wikipedia, webSearch, joke };
