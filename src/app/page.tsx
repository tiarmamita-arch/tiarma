"use client";
import { useState, useEffect, useRef } from "react";
import {
  FaMicrophone,
  FaPlus,
  FaPaperPlane,
  FaSearch,
  FaTrash,
  FaPaperclip,
  FaComments,
} from "react-icons/fa";

interface Message {
  role: "user" | "ai";
  text: string;
  media?: string;
}

interface Chat {
  id: number;
  title: string;
  messages: Message[];
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [recording, setRecording] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll ke bawah saat messages berubah
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Kirim pesan ke API dan update state dengan functional updates
  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setLoading(true);

    const userMessage: Message = { role: "user", text: prompt };

    // Tambah user message
    setMessages((prev) => [...prev, userMessage]);

    // Panggil API
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      const aiMessage: Message = {
        role: "ai",
        text: data.output || data.error || "Terjadi kesalahan.",
      };

      // Update messages & chats atomically
      setMessages((prev) => {
        const updated = [...prev, aiMessage];
        return updated;
      });

      if (activeChat !== null) {
        setChats((prevChats) => {
          const copy = prevChats.map((c) => ({ ...c, messages: [...c.messages] }));
          if (!copy[activeChat]) return prevChats;
          copy[activeChat].messages = [...copy[activeChat].messages, userMessage, aiMessage];
          return copy;
        });
      }

      setPrompt("");
    } catch (err) {
      setMessages((prev) => [...prev, { role: "ai", text: "Gagal menghubungi server." }]);
    } finally {
      setLoading(false);
    }
  };

  // Mulai chat baru — hitung indeks baru secara sinkron
  const newChat = () => {
    const newIndex = chats.length;
    const newChatObj: Chat = { id: newIndex, title: `Chat ${newIndex + 1}`, messages: [] };
    setChats((prev) => [...prev, newChatObj]);
    setActiveChat(newIndex);
    setMessages([]);
  };

  // Voice input (fallback memeriksa kedua API)
  const startRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser kamu tidak mendukung voice input.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "id-ID";
    recognition.interimResults = false;
    recognition.start();
    setRecording(true);

    recognition.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setPrompt(text);
      setRecording(false);
    };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);
  };

  // Upload file -> gunakan FileReader untuk preview dataURL
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const media = reader.result as string;
      const userMessage: Message = { role: "user", text: `📎 Mengirim: ${file.name}`, media };
      setMessages((prev) => [...prev, userMessage]);

      if (activeChat !== null) {
        setChats((prevChats) => {
          const copy = prevChats.map((c) => ({ ...c, messages: [...c.messages] }));
          if (copy[activeChat]) {
            copy[activeChat].messages.push(userMessage);
          }
          return copy;
        });
      }
    };
    reader.readAsDataURL(file);
    // reset input supaya bisa upload file yang sama lagi bila perlu
    e.currentTarget.value = "";
  };

  // Filter messages lokal berdasarkan searchTerm
  const visibleMessages =
    searchTerm.trim().length > 0
      ? messages.filter((m) => m.text.toLowerCase().includes(searchTerm.toLowerCase()))
      : messages;

  // Hapus semua pesan pada view aktif
  const handleClear = () => {
    setMessages([]);
    if (activeChat !== null) {
      setChats((prev) => {
        const copy = prev.map((c) => ({ ...c }));
        if (copy[activeChat]) copy[activeChat].messages = [];
        return copy;
      });
    }
  };

  return (
    <main
      className={`flex min-h-screen ${
        darkMode ? "bg-[#0b1020] text-gray-100" : "bg-gradient-to-br from-indigo-200 via-purple-200 to-pink-200 text-gray-900"
      }`}
    >
      {/* Sidebar */}
      <aside className={`w-72 p-5 border-r ${darkMode ? "border-gray-800 bg-[#071023]/60" : "bg-white/50 backdrop-blur-md"}`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">💬 Chats</h2>
          <button
            onClick={newChat}
            title="Chat Baru"
            className="p-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 transition"
          >
            <FaPlus />
          </button>
        </div>

        <div className="space-y-2 max-h-[60vh] overflow-auto pr-1">
          {chats.length === 0 && <div className="text-sm text-gray-400">Belum ada chat. Klik + untuk mulai.</div>}
          {chats.map((chat, i) => (
            <div
              key={chat.id}
              onClick={() => {
                setActiveChat(i);
                setMessages(chat.messages);
              }}
              className={`cursor-pointer px-3 py-2 rounded-lg flex justify-between items-center ${
                activeChat === i ? "bg-indigo-600 text-white" : "hover:bg-indigo-100/60"
              }`}
            >
              <div className="truncate">{chat.title}</div>
              <div className="text-xs text-gray-400">{chat.messages.length}</div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col items-center p-6 relative">
        {/* Dark mode toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="absolute top-6 right-8 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-sm hover:scale-105 transition"
        >
          {darkMode ? "☀️ Light" : "🌙 Dark"}
        </button>

        <h1 className="text-3xl font-bold mb-3" style={{ color: darkMode ? "#9aa6ff" : undefined }}>
          🤖 Tiarma AI — v4.0
        </h1>

        {/* Search */}
        <div className="flex w-full max-w-3xl mb-3 items-center gap-2">
          <FaSearch className="text-gray-400" />
          <input
            type="text"
            placeholder="Cari dalam chat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Chat area */}
        <div
          className={`flex flex-col w-full max-w-3xl h-[62vh] overflow-auto rounded-2xl p-4 border shadow-xl ${
            darkMode ? "bg-[#071026]/60 border-[#10203a]" : "bg-white/60 border-white/30 backdrop-blur-md"
          }`}
        >
          {visibleMessages.map((m, idx) => (
            <div key={idx} className={`mb-3 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "ai" && (
                <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center mr-3 shadow">🤖</div>
              )}

              <div
                className={`px-4 py-3 rounded-2xl max-w-[75%] ${m.role === "user" ? "bg-indigo-600 text-white rounded-br-none" : "bg-gray-100 text-gray-900 rounded-bl-none"} shadow`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>
                {m.media && (
                  <div className="mt-2">
                    {/* Jika media adalah image */}
                    {m.media.startsWith("data:image") ? (
                      <img src={m.media} alt="upload" className="rounded-md max-h-72 object-contain" />
                    ) : m.media.startsWith("data:video") ? (
                      <video controls src={m.media} className="rounded-md max-h-72" />
                    ) : (
                      <a href={m.media} target="_blank" rel="noreferrer" className="underline text-sm">
                        Lihat file
                      </a>
                    )}
                  </div>
                )}
              </div>

              {m.role === "user" && <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center ml-3 shadow">😊</div>}
            </div>
          ))}

          {loading && (
            <div className="flex items-center text-gray-400 mt-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center mr-3">🤖</div>
              <div className="flex gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce delay-150">●</span>
                <span className="animate-bounce delay-300">●</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input bar */}
        <div className="flex w-full max-w-3xl mt-4 items-center gap-3">
          <label htmlFor="file-upload" className="text-indigo-400 text-2xl cursor-pointer p-2 rounded-md hover:bg-white/5">
            <FaPaperclip />
            <input id="file-upload" type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} />
          </label>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="Ketik pesan atau rekam suara..."
            className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            onClick={startRecording}
            className={`p-3 rounded-full ${recording ? "bg-red-600 animate-pulse" : "bg-indigo-600 hover:bg-indigo-700"} text-white`}
            title="Rekam suara"
          >
            <FaMicrophone />
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-3 rounded-xl font-semibold flex items-center gap-2"
          >
            <FaPaperPlane />
            Kirim
          </button>
        </div>

        {/* action buttons */}
        <div className="flex gap-4 mt-4">
          <button onClick={() => { newChat(); }} className="text-indigo-400 hover:text-indigo-600 flex items-center gap-2">
            <FaComments /> Chat Baru
          </button>
          <button onClick={handleClear} className="text-red-400 hover:text-red-600 flex items-center gap-2">
            <FaTrash /> Hapus Chat
          </button>
        </div>

        <footer className="mt-6 text-sm text-gray-400">Dibuat dengan 💜 oleh <span className="font-semibold">Tiarma</span></footer>
      </div>
    </main>
  );
}