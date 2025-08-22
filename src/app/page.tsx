"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "ai";
  content: string;
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;

    const userMessage: Message = { role: "user", content: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setPrompt("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Terjadi kesalahan");

      const aiMessage: Message = { role: "ai", content: data.output };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Auto scroll to bottom
  useEffect(() => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <main className="flex flex-col max-w-3xl mx-auto h-screen p-4">
      <h1 className="text-3xl font-bold text-center mb-4">
        Coba Gemini di Next.js
      </h1>

      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto space-y-4 bg-gray-100 p-4 rounded border"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`max-w-[80%] p-3 rounded-lg text-sm whitespace-pre-wrap ${
              msg.role === "user"
                ? "bg-blue-600 text-white self-end ml-auto"
                : "bg-white border self-start"
            }`}
          >
            {msg.content}
          </div>
        ))}

        {loading && (
          <div className="text-gray-500 text-sm italic">Gemini sedang mengetik...</div>
        )}
      </div>

      <form
        onSubmit={handleGenerate}
        className="flex items-center gap-2 mt-4"
      >
        <input
          type="text"
          className="flex-1 p-3 border rounded focus:outline-none"
          placeholder="Tulis pesan…"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button
          type="submit"
          className="px-4 py-2 bg-black text-white rounded disabled:opacity-50"
          disabled={loading || !prompt.trim()}
        >
          Kirim
        </button>
      </form>

      {error && <p className="text-red-600 mt-2">Error: {error}</p>}
    </main>
  );
}
