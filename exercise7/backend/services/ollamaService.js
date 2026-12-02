require("dotenv").config();

async function askOllama(message, history = []) {
    const url = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
    const model = process.env.OLLAMA_MODEL || "llama3.2:1b";

    const messages = [
        {
            role: "system",
            content: "You are Nexora AI, a helpful, friendly and intelligent assistant. Give clear, useful answers."
        },
        ...history.slice(-10).map(item => ({
            role: item.role === "assistant" ? "assistant" : "user",
            content: String(item.content || "")
        })),
        {
            role: "user",
            content: message
        }
    ];

    const response = await fetch(`${url}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model,
            messages,
            stream: false
        })
    });

    if (!response.ok) {
        throw new Error(
            `Ollama returned ${response.status}. Check that Ollama is running and the model is installed.`
        );
    }

    const data = await response.json();
    return data.message?.content || "I could not generate a response.";
}

module.exports = { askOllama };
