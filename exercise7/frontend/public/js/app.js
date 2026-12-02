const API = "/api";

const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatMessages = document.getElementById("chatMessages");
const welcome = document.getElementById("welcome");
const sendBtn = document.getElementById("sendBtn");

let conversationId = `chat-${Date.now()}`;
let conversationHistory = [];

function addMessage(role, text) {
    welcome.style.display = "none";

    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "Y" : "N";

    const content = document.createElement("div");
    content.className = "message-body";

    const label = document.createElement("div");
    label.className = "message-label";
    label.textContent = role === "user" ? "You" : "Nexora AI";

    const textElement = document.createElement("div");
    textElement.textContent = text;

    content.append(label, textElement);
    wrapper.append(avatar, content);
    chatMessages.appendChild(wrapper);

    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    return wrapper;
}

async function sendMessage(message) {
    if (!message.trim()) return;

    addMessage("user", message);
    conversationHistory.push({ role: "user", content: message });

    messageInput.value = "";
    sendBtn.disabled = true;
    sendBtn.textContent = "...";

    const loading = addMessage("assistant", "Nexora is thinking...");

    try {
        const response = await fetch(`${API}/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message,
                conversationId,
                history: conversationHistory.slice(0, -1)
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Something went wrong.");
        }

        conversationId = data.conversationId;
        loading.querySelector(".message-body div:last-child").textContent = data.answer;
        conversationHistory.push({ role: "assistant", content: data.answer });
        addHistoryItem(message);
    } catch (error) {
        loading.querySelector(".message-body div:last-child").textContent =
            `Error: ${error.message}\n\nMake sure Ollama is running and your model is installed.`;
    } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = "↑";
        messageInput.focus();
    }
}

chatForm.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(messageInput.value.trim());
});

messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        sendMessage(button.dataset.prompt);
    });
});

function addHistoryItem(text) {
    const list = document.getElementById("historyList");

    const empty = list.querySelector(".empty-history");
    if (empty) empty.remove();

    const item = document.createElement("button");
    item.className = "history-item";
    item.textContent = "◦ " + text;
    item.title = text;
    item.addEventListener("click", () => {
        messageInput.value = text;
        messageInput.focus();
    });

    list.prepend(item);
}

document.getElementById("newChatBtn").addEventListener("click", () => {
    conversationId = `chat-${Date.now()}`;
    conversationHistory = [];
    chatMessages.innerHTML = "";
    welcome.style.display = "block";
    messageInput.value = "";
});

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        const page = button.dataset.page;

        document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
        button.classList.add("active");

        document.querySelectorAll(".page").forEach(item => item.classList.remove("active-page"));
        document.getElementById(`${page}Page`).classList.add("active-page");

        const titles = {
            chat: "AI Assistant",
            explore: "Explore & Search",
            knowledge: "Knowledge Base",
            tools: "AI Tools"
        };

        document.getElementById("pageTitle").textContent = titles[page];
        document.getElementById("sidebar").classList.remove("open");
    });
});

document.getElementById("menuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

async function runSearch(endpoint, query, target) {
    target.textContent = "Searching...";

    try {
        const response = await fetch(`${API}/search/${endpoint}?q=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Search failed.");
        }

        target.innerHTML = "";

        if (!data.results.length) {
            target.textContent = "No results found. Try another search.";
            return;
        }

        data.results.forEach(result => {
            const item = document.createElement("div");
            item.className = "result-item";

            const link = document.createElement("a");
            link.textContent = result.title;
            link.href = result.url || "#";
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            const description = document.createElement("p");
            description.textContent = result.description || "";

            item.append(link, description);
            target.appendChild(item);
        });
    } catch (error) {
        target.textContent = error.message;
    }
}

document.getElementById("webSearchForm").addEventListener("submit", event => {
    event.preventDefault();
    const query = document.getElementById("webSearchInput").value.trim();
    if (query) runSearch("web", query, document.getElementById("webResults"));
});

document.getElementById("wikiForm").addEventListener("submit", event => {
    event.preventDefault();
    const query = document.getElementById("wikiInput").value.trim();
    if (query) runSearch("wikipedia", query, document.getElementById("wikiResults"));
});

document.getElementById("jokeBtn").addEventListener("click", async () => {
    const result = document.getElementById("jokeResult");
    result.textContent = "Finding a joke...";

    try {
        const response = await fetch(`${API}/search/joke`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Could not get a joke.");
        }

        result.textContent = data.joke;
    } catch (error) {
        result.textContent = error.message;
    }
});

async function checkConnection() {
    const status = document.getElementById("connectionStatus");

    try {
        const response = await fetch(`${API}/health`);
        const data = await response.json();
        status.textContent = data.status;
    } catch {
        status.textContent = "Connection unavailable";
    }
}

checkConnection();
