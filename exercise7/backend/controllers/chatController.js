const { askOllama } = require("../services/ollamaService");
const { getDatabase } = require("../config/database");

async function sendMessage(req, res) {
    try {
        const { message, conversationId, history } = req.body;

        if (!message || !String(message).trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a message."
            });
        }

        const id = conversationId || `chat-${Date.now()}`;
        const answer = await askOllama(
            String(message).trim(),
            Array.isArray(history) ? history : []
        );

        const db = getDatabase();

        if (db) {
            try {
                await db.execute(
                    "INSERT INTO chat_messages (conversation_id, role, message) VALUES (?, ?, ?)",
                    [id, "user", String(message)]
                );

                await db.execute(
                    "INSERT INTO chat_messages (conversation_id, role, message) VALUES (?, ?, ?)",
                    [id, "assistant", answer]
                );
            } catch (databaseError) {
                console.error("Could not save chat:", databaseError.message);
            }
        }

        res.json({
            success: true,
            conversationId: id,
            answer
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

async function getHistory(req, res) {
    try {
        const db = getDatabase();

        if (!db) {
            return res.json({ success: true, messages: [] });
        }

        const [rows] = await db.execute(
            "SELECT id, conversation_id, role, message, created_at FROM chat_messages ORDER BY id DESC LIMIT 100"
        );

        res.json({ success: true, messages: rows.reverse() });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not load chat history."
        });
    }
}

module.exports = { sendMessage, getHistory };
