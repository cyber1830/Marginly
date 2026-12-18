"use client";
import { useState } from "react";
import Link from "next/link";
import { Mic, Search, Square } from "lucide-react";
export default function AgentPage() {
  const [message, setMessage] = useState("");
  const [zipcode, setZipcode] = useState("400001");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [suggestedAction, setSuggestedAction] = useState("");
  const [voiceError, setVoiceError] = useState("");
  function toggleVoice() {
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    };
    const SpeechRecognition =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice input is not supported in this browser.");
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setVoiceError("I could not hear that. Please try again.");
    };
    recognition.onresult = (event: any) => {
      setMessage(event.results[0][0].transcript);
      setVoiceError("");
    };
    recognition.start();
  }
  async function ask(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, zipcode }),
    });
    const data = await response.json();
    setReply(response.ok ? data.reply : "Please sign in to use the agent.");
    setSuggestedAction(
      response.ok
        ? "Review this recommendation in Menu Studio before applying it."
        : "",
    );
    setBusy(false);
  }
  return (
    <main className="min-h-screen bg-[#f3eee7] px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="font-bold text-forest">
          ← Dashboard
        </Link>
        <p className="mt-16 text-xs font-bold uppercase tracking-[.18em] text-forest">
          Marginly Agent
        </p>
        <h1 className="mt-4 font-display text-6xl">Ask your menu agent.</h1>
          <p className="mt-4 max-w-2xl text-ink/55">
          Search your restaurant operation by typing or speaking. The agent can
          look across pricing, menu gaps, orders and market signals, then draft
          the next action for your approval.
        </p>
        <section className="mt-10 rounded-card border border-ink/10 bg-paper p-7">
          <div className="min-h-40 rounded-xl bg-[#f3eee7] p-5 text-sm">
            {reply ? (
              <>
                <b className="text-forest">Agent</b>
                <p className="mt-3 leading-7">{reply}</p>
                <span className="mt-4 inline-block rounded-full bg-[#e6f0e8] px-3 py-1 text-xs text-forest">
                  Approval required
                </span>
              </>
            ) : (
              <p className="text-ink/45">
                Try: “What should I price my biryani at?”
              </p>
            )}
          </div>
          <div className="mb-5 flex flex-wrap gap-2">
            {["What should I price my biryani at?", "Find menu gaps", "Show today's orders"].map((prompt) => (
              <button
                type="button"
                key={prompt}
                onClick={() => setMessage(prompt)}
                className="rounded-full border border-ink/15 px-3 py-2 text-xs text-ink/60 hover:border-forest hover:text-forest"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form onSubmit={ask} className="mt-5 flex flex-wrap gap-2">
            <input
              value={zipcode}
              onChange={(event) => setZipcode(event.target.value)}
              inputMode="numeric"
              aria-label="Restaurant PIN code"
              className="w-28 rounded-lg border border-ink/15 bg-white p-3 outline-none focus:border-forest"
            />
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              required
              placeholder="Ask about price, menu gaps or a family combo"
              className="min-w-0 flex-1 rounded-lg border border-ink/15 bg-white p-3 outline-none focus:border-forest"
            />
            <button
              type="button"
              onClick={toggleVoice}
              aria-label={listening ? "Stop voice input" : "Use voice input"}
              className={`rounded-full border px-4 py-3 ${listening ? "border-tomato text-tomato" : "border-forest text-forest"}`}
            >
              {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              disabled={busy}
              className="rounded-full bg-forest px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy ? "Thinking…" : "Ask agent"}
            </button>
          </form>
          {voiceError && <p className="mt-3 text-xs text-tomato">{voiceError}</p>}
          {suggestedAction && (
            <div className="mt-5 flex items-center gap-2 rounded-lg bg-[#e6f0e8] p-4 text-xs text-forest">
              <Search className="h-4 w-4 shrink-0" />
              {suggestedAction}
            </div>
          )}
          <p className="mt-4 text-xs text-ink/45">
            Illustrative agent response · connect an LLM and licensed market
            data for production.
          </p>
        </section>
      </div>
    </main>
  );
}
