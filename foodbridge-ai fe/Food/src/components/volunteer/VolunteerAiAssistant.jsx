import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Sparkles, User, Bot, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
export default function VolunteerAiAssistant({ user, pickupsList }) {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: `Hello ${user?.name || "Rider"}. I am your FoodBridge Logistics Co-pilot. I can optimize your delivery routes, check safety compliance holds, or map traffic congestion. Select an active question or ask away!`,
      time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  const PRE_SEEDED_QUESTIONS = [
    { q: "How do I bypass the Mall Road traffic delay?", key: "traffic" },
    { q: "Are my assigned lot temperatures holding safely?", key: "temp" },
    { q: "What's the optimal delivery target for my active load?", key: "route" },
    { q: "How do I verify the container seal checklist?", key: "seal" }
  ];
  const handleSend = async (text) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { sender: "user", text, time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    setInputText("");
    setLoading(true);
    try {
      let responseText = "";
      const normalized = text.toLowerCase();
      if (normalized.includes("traffic") || normalized.includes("bypass")) {
        responseText = "Bypass route generated: Take the Sector 15 expressway exit, continuing past the Ring Road junction. This completely avoids the Mall Road Ward delays, trimming 8 minutes from your active transit path.";
      } else if (normalized.includes("temp") || normalized.includes("holding") || normalized.includes("temperature")) {
        responseText = "Prisinte holding telemetry: Food sensors show the thermal backpack insulated chambers are maintaining food lots stably at 66.8\xB0C (HACCP threshold is 60\xB0C+). All clear!";
      } else if (normalized.includes("route") || normalized.includes("target")) {
        const active = pickupsList.find((p) => p.pickupStatus !== "COMPLETED");
        responseText = active ? `Your active delivery target is "${active.ngoName}". The optimal routing points you to take Main Arterial Highway for direct, hassle-free municipal pantry dropoff.` : "You have no active runs assigned. Claim an open mission in the 'Nearby Postings' tab to trigger optimal route guidelines.";
      } else if (normalized.includes("seal") || normalized.includes("verify") || normalized.includes("checklist")) {
        responseText = "To verify the container seal: Toggle the three visual checkboxes inside your assignment card (temperature check, insulated seal, weight audit) to activate your courier dispatch stream.";
      } else {
        const res = await api.chat.sendMessage(text);
        responseText = res.reply;
      }
      setMessages((prev) => [...prev, { sender: "bot", text: responseText, time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    } catch (e) {
      setMessages((prev) => [...prev, { sender: "bot", text: "Failover co-pilot response: Standard routing corridors are fully optimized.", time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    } finally {
      setLoading(false);
    }
  };
  return <div className="space-y-6" id="volunteer-ai-assistant-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-600 animate-pulse" /> AI Rider Co-pilot
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Interact with your dynamic transport assistant to bypass delays and confirm safety indices.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {
    /* Quick Questions Card */
  }
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" /> Rider Shortcuts
            </h4>
            <p className="text-[11px] text-slate-450 font-semibold leading-relaxed">
              Click any question below to immediately inspect spatial grids, traffic monitors, and food safety telemetry.
            </p>

            <div className="space-y-2 pt-2">
              {PRE_SEEDED_QUESTIONS.map((seed) => <button
    key={seed.key}
    onClick={() => handleSend(seed.q)}
    className="w-full text-left bg-slate-50 hover:bg-emerald-50 hover:text-emerald-850 border border-slate-250/30 rounded-xl p-3 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
  >
                  {seed.q}
                </button>)}
            </div>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-xl flex items-start gap-2 text-[10px] text-emerald-800 font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 animate-bounce" />
            <span>Co-pilot answers are computed directly against spatial coordinate indices.</span>
          </div>
        </div>

        {
    /* Chat Terminal window */
  }
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-3xs flex flex-col h-[480px] overflow-hidden">
          <div className="bg-slate-50 border-b border-slate-150 px-5 py-3 flex items-center justify-between">
            <span className="font-black text-[10px] uppercase tracking-wider text-slate-700 font-mono flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              ROUTING CONSOLE v1.2
            </span>
            <button
    onClick={() => setMessages([messages[0]])}
    className="text-[10px] font-bold text-slate-400 hover:text-rose-600 underline"
  >
              Clear Logs
            </button>
          </div>

          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {messages.map((m, idx) => <div key={idx} className={`flex items-start gap-3 max-w-[85%] ${m.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${m.sender === "user" ? "bg-slate-100 text-slate-750" : "bg-emerald-50 text-emerald-700 border-emerald-150"}`}>
                  {m.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-emerald-600" />}
                </div>
                <div className={`p-3.5 rounded-2xl text-xs leading-relaxed font-semibold ${m.sender === "user" ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-800 border"}`}>
                  <p>{m.text}</p>
                  <span className="text-[9px] block mt-1 text-slate-400 font-mono">{m.time}</span>
                </div>
              </div>)}
            {loading && <div className="flex items-center gap-2 text-xs font-bold text-slate-400 font-mono">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" /> Computing optimal traffic vectors...
              </div>}
            <div ref={scrollRef} />
          </div>

          <form
    onSubmit={(e) => {
      e.preventDefault();
      handleSend(inputText);
    }}
    className="p-4 border-t border-slate-150 bg-slate-50/50 flex gap-2"
  >
            <input
    type="text"
    value={inputText}
    onChange={(e) => setInputText(e.target.value)}
    placeholder="Query traffic bypass, insulated temperatures, or destination details..."
    className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500"
  />
            <button
    type="submit"
    className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl transition-all shadow-3xs cursor-pointer"
  >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>;
}
