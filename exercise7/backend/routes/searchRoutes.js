const express = require("express");
const router = express.Router();

const {
    wikipedia,
    webSearch,
    joke
} = require("../controllers/searchController");

router.get("/wikipedia", wikipedia);
router.get("/web", webSearch);
router.get("/joke", joke);

module.exports = router;
