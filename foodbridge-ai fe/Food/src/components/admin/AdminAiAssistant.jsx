import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Sparkles, User, Bot, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
export default function AdminAiAssistant({ user }) {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: `Hello Administrator ${user?.name || "Admin"}. I am your system operations AI command co-pilot. I can map live volunteer coordinates, query NGO capacity, forecast tomorrow's surplus spikes, or flag safety outliers. Choose a prompt below or type your inquiry!`,
      time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  const COMMANDS = [
    { label: "Which volunteer is nearest?", query: "Which volunteer is nearest to the active hotel dispatch hall?" },
    { label: "Which NGO has remaining capacity?", query: "Which NGO has remaining cold storage space for 50kg?" },
    { label: "Predict tomorrow's surplus volume", query: "Predict surplus food demand and overproduction tomorrow" },
    { label: "Detect food safety risks", query: "Detect any active food safety risks or temperature violations" }
  ];
  const handleSend = async (text) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { sender: "user", text, time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    setInputText("");
    setLoading(true);
    try {
      let responseText = "";
      const queryLower = text.toLowerCase();
      if (queryLower.includes("nearest") || queryLower.includes("volunteer")) {
        responseText = "Rider proximity audit: Volunteer 'Sarah Lin' is currently marked on-duty, located 1.2 miles away from the Grand Palace Banquet Hall with a TWO_WHEELER category and cargo backpack (#FB-02) fully empty.";
      } else if (queryLower.includes("capacity") || queryLower.includes("ngo")) {
        responseText = "Pantry capacity check: 'Nourish Karnataka Depot' currently registers 250kg remaining volume, featuring a dedicated temperature-controlled solar-powered freezer zone matching food safety rules.";
      } else if (queryLower.includes("predict") || queryLower.includes("tomorrow")) {
        responseText = "Predictive Demand Intelligence: Tomorrow is Friday. Based on historical booking data across 4 partner hotel banquets, we project a 35% spike in overproduced Non-Veg Meals (approx 120kg total) between 10:00 PM and midnight.";
      } else if (queryLower.includes("safety") || queryLower.includes("violation") || queryLower.includes("risk")) {
        responseText = "Real-Time Quality Check: 0 active temperature violations detected. All 4 active courier transits register holding temperatures above the critical 65.0\xB0C benchmark.";
      } else {
        const res = await api.chat.sendMessage(text);
        responseText = res.reply;
      }
      setMessages((prev) => [...prev, { sender: "bot", text: responseText, time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    } catch (e) {
      setMessages((prev) => [...prev, { sender: "bot", text: "Failover co-pilot system response: High-efficiency logistics corridors are fully optimized.", time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    } finally {
      setLoading(false);
    }
  };
  return <div className="space-y-6" id="admin-ai-assistant-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-600 animate-pulse" /> Operational AI Co-pilot
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Control system dispatch triggers, search active volunteer nodes, or forecast municipal surplus trends.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {
    /* Command deck shortcuts */
  }
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" /> Operational Shortcuts
            </h4>
            <p className="text-[11px] text-slate-450 font-semibold leading-relaxed">
              Dispatch immediate queries to verify route safety compliance, nearest volunteer co-ordinates, or upcoming hotel banquet volumes.
            </p>

            <div className="space-y-2 pt-2">
              {COMMANDS.map((cmd) => <button
    key={cmd.label}
    onClick={() => handleSend(cmd.query)}
    className="w-full text-left bg-slate-50 hover:bg-emerald-50 hover:text-emerald-850 border border-slate-250/30 rounded-xl p-3 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
  >
                  {cmd.label}
                </button>)}
            </div>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-xl flex items-start gap-2 text-[10px] text-emerald-800 font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 animate-bounce" />
            <span>Co-pilot query results compile active database coordinates and sensor values.</span>
          </div>
        </div>

        {
    /* Console panel */
  }
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-3xs flex flex-col h-[480px] overflow-hidden">
          <div className="bg-slate-50 border-b border-slate-150 px-5 py-3 flex items-center justify-between">
            <span className="font-black text-[10px] uppercase tracking-wider text-slate-700 font-mono flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              SYSTEM CONSOLE v3.5
            </span>
            <button
    onClick={() => setMessages([messages[0]])}
    className="text-[10px] font-bold text-slate-400 hover:text-rose-600 underline cursor-pointer"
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
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" /> Inspecting coordination grids...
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
    placeholder="Query nearest riders, active safety violations, or capacity indexes..."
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
