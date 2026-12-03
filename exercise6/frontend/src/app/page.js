
"use client";

import { useEffect, useRef, useState } from "react";

const API = "http://localhost:5001";

export default function Home() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [message, setMessage] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const activeChat = chats.find(c => c.id === activeId);

  useEffect(() => {
    const saved = JSON.parse(
      localStorage.getItem("localchat-chats") || "[]"
    );

    if (saved.length) {
      setChats(saved);
      setActiveId(saved[0].id);
    } else {
      const first = {
        id: crypto.randomUUID(),
        title: "New conversation",
        messages: []
      };
      setChats([first]);
      setActiveId(first.id);
    }
  }, []);

  useEffect(() => {
    if (chats.length) {
      localStorage.setItem(
        "localchat-chats",
        JSON.stringify(chats)
      );
    }
  }, [chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [activeChat?.messages, loading]);

  function newChat() {
    const chat = {
      id: crypto.randomUUID(),
      title: "New conversation",
      messages: []
    };

    setChats(old => [chat, ...old]);
    setActiveId(chat.id);
    setMessage("");
    removeImage();
    setNotice("");
  }

  function removeImage() {
    setImage(null);
    setPreview("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  function uploadImage(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNotice("Please select an image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setNotice("Image must be smaller than 8MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setPreview(reader.result);
      setImage(file);
      setNotice("");
    };

    reader.readAsDataURL(file);
  }

  async function sendMessage(e) {
    e?.preventDefault();

    if ((!message.trim() && !image) || loading || !activeChat) {
      return;
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message.trim() || "Describe this image.",
      imagePreview: preview
    };

    const updatedMessages = [
      ...activeChat.messages,
      userMessage
    ];

    setChats(old =>
      old.map(chat =>
        chat.id === activeId
          ? {
              ...chat,
              title: chat.messages.length
                ? chat.title
                : userMessage.content.slice(0, 35),
              messages: updatedMessages
            }
          : chat
      )
    );

    const currentImage = image;
    setMessage("");
    setLoading(true);
    setNotice("");

    try {
      const form = new FormData();

      form.append(
        "messages",
        JSON.stringify(
          updatedMessages.map(m => ({
            role: m.role,
            content: m.content
          }))
        )
      );

      if (currentImage) {
        form.append("image", currentImage);
      }

      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        body: form
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed.");
      }

      const aiMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply
      };

      setChats(old =>
        old.map(chat =>
          chat.id === activeId
            ? {
                ...chat,
                messages: [
                  ...updatedMessages,
                  aiMessage
                ]
              }
            : chat
        )
      );

      removeImage();

    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  function deleteChat(id, e) {
    e.stopPropagation();

    const remaining = chats.filter(c => c.id !== id);

    if (remaining.length === 0) {
      const first = {
        id: crypto.randomUUID(),
        title: "New conversation",
        messages: []
      };

      setChats([first]);
      setActiveId(first.id);
    } else {
      setChats(remaining);

      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
    }
  }

  return (
    <main className="flex h-screen bg-white text-gray-800">

      {/* SIDEBAR */}

      <aside className="w-64 bg-[#fcf9fc] border-r border-pink-100 flex flex-col p-4">

        <h1 className="text-xl font-bold text-pink-600 mb-7">
          ✦ LocalChat
        </h1>

        <button
          onClick={newChat}
          className="border border-pink-200 bg-white text-pink-600 rounded-xl p-3 hover:bg-pink-50 transition"
        >
          ＋ New Chat
        </button>

        <p className="text-xs text-gray-400 font-semibold mt-8 mb-3">
          YOUR CHATS
        </p>

        <div className="flex-1 overflow-y-auto space-y-2">

          {chats.map(chat => (
            <div
              key={chat.id}
              onClick={() => {
                setActiveId(chat.id);
                setNotice("");
              }}
              className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer text-sm ${
                activeId === chat.id
                  ? "bg-pink-100 text-pink-700"
                  : "hover:bg-pink-50 text-gray-600"
              }`}
            >
              <span className="truncate flex-1">
                ◌ {chat.title}
              </span>

              <button
                onClick={e => deleteChat(chat.id, e)}
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 ml-2"
              >
                ×
              </button>
            </div>
          ))}

        </div>

        <div className="border-t border-pink-100 pt-4 text-xs text-gray-500">
          <p>🟢 Running locally</p>
          <p className="mt-2">Ollama AI Assistant</p>
        </div>

      </aside>

      {/* MAIN CHAT */}

      <section className="flex-1 flex flex-col min-w-0">

        {/* HEADER */}

        <header className="h-16 border-b border-pink-100 flex items-center justify-between px-6">

          <div>
            <h2 className="font-semibold text-sm">
              {activeChat?.title || "New Conversation"}
            </h2>

            <p className="text-xs text-pink-500">
              Chat with AI Assistant
            </p>
          </div>

          <span className="text-xs border border-pink-100 rounded-full px-3 py-2 text-gray-500">
            🟢 Private AI
          </span>

        </header>

        {/* MESSAGES */}

        <div className="flex-1 overflow-y-auto p-6">

          {!activeChat?.messages.length ? (

            <div className="h-full flex flex-col items-center justify-center text-center">

              <div className="w-14 h-14 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center text-3xl mb-5">
                ✦
              </div>

              <h2 className="text-2xl font-bold">
                How can I help you today zxp?
              </h2>

              <p className="text-gray-400 text-sm mt-3">
                Ask anything or upload an image.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mt-8 w-full max-w-lg">

                <button
                  onClick={() => setMessage("Explain artificial intelligence simply.")}
                  className="border border-pink-100 rounded-xl p-4 text-sm hover:bg-pink-50 text-left"
                >
                  💡 Explain AI
                </button>

                <button
                  onClick={() => setMessage("Help me write JavaScript code.")}
                  className="border border-pink-100 rounded-xl p-4 text-sm hover:bg-pink-50 text-left"
                >
                  💻 Help with coding
                </button>

              </div>

            </div>

          ) : (

            <div className="max-w-3xl mx-auto space-y-7">

              {activeChat.messages.map(msg => (

                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >

                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                      ✦
                    </div>
                  )}

                  <div className="max-w-[80%]">

                    <p className="text-xs text-gray-400 mb-2">
                      {msg.role === "user" ? "You" : "LocalChat AI"}
                    </p>

                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Uploaded image"
                        className="max-w-64 max-h-64 rounded-xl mb-2 object-contain"
                      />
                    )}

                    <div
                      className={`p-4 rounded-xl text-sm leading-7 whitespace-pre-wrap break-words ${
                        msg.role === "user"
                          ? "bg-pink-500 text-white rounded-tr-none"
                          : "bg-[#fcf9fc] border border-pink-50 rounded-tl-none"
                      }`}
                    >
                      {msg.content}
                    </div>

                  </div>

                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-full bg-pink-500 text-white flex items-center justify-center shrink-0">
                      Y
                    </div>
                  )}

                </div>

              ))}

              {loading && (
                <div className="text-sm text-pink-500 animate-pulse">
                  ✦ AI is thinking...
                </div>
              )}

              <div ref={bottomRef} />

            </div>

          )}

        </div>

        {/* COMPOSER */}

        <div className="border-t border-pink-100 p-4">

          <div className="max-w-3xl mx-auto">

            {notice && (
              <p className="text-red-500 text-xs mb-3">
                {notice}
              </p>
            )}

            {preview && (
              <div className="flex items-center gap-3 mb-3 border rounded-xl p-2">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-12 h-12 rounded-lg object-cover"
                />

                <span className="text-xs text-gray-500 flex-1">
                  Image attached
                </span>

                <button onClick={removeImage}>×</button>
              </div>
            )}

            <form
              onSubmit={sendMessage}
              className="flex items-center gap-2 border border-pink-100 rounded-2xl p-2 shadow-sm focus-within:border-pink-300"
            >

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={uploadImage}
              />

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 text-xl hover:bg-pink-100"
                title="Upload image"
              >
                ＋
              </button>

              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Type your message..."
                rows={1}
                className="flex-1 resize-none outline-none text-sm p-2 bg-transparent"
              />

              <button
                type="submit"
                disabled={loading || (!message.trim() && !image)}
                className="w-10 h-10 rounded-xl bg-pink-500 text-white hover:bg-pink-600 disabled:opacity-40"
              >
                ➤
              </button>

            </form>

            <p className="text-center text-[10px] text-gray-400 mt-3">
              Local AI · Powered by Ollama
            </p>

          </div>

        </div>

      </section>

    </main>
  );
}
