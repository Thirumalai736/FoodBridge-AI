import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Send, X, Bot, AlertCircle, RefreshCw, Sparkles } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store";
import { sendMessageThunk, addLocalMessage, clearChatHistory, toggleChatWindow } from "./chatbotSlice";
import MessageBubble from "./MessageBubble";
export const ChatWindow = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { messages, loading, error, isOpen } = useAppSelector((state) => state.chatbot);
  const { user } = useAppSelector((state) => state.auth);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, loading, isOpen]);
  if (!isOpen) return null;
  const handleSend = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    dispatch(
      addLocalMessage({
        id: `user-${Date.now()}`,
        sender: "user",
        text: trimmed,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      })
    );
    setInputValue("");
    const currentRole = user?.role || "GUEST";
    dispatch(sendMessageThunk({
      message: trimmed,
      pageRoute: location.pathname,
      role: currentRole
    }));
  };
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSend(inputValue);
    }
  };
  const getContextSuggestions = () => {
    const path = location.pathname.toLowerCase();
    const role = user?.role?.toUpperCase();
    if (role === "DONOR" || path.startsWith("/donor")) {
      return {
        title: "Donor Suggestions",
        items: [
          "Donate Food",
          "Track Donation",
          "Food Analysis",
          "Nearby NGOs",
          "Volunteer Tracking",
          "Donation History"
        ]
      };
    }
    if (role === "NGO" || path.startsWith("/ngo")) {
      return {
        title: "NGO Suggestions",
        items: [
          "Incoming Donations",
          "Accept Donation",
          "Volunteer Tracking",
          "Inspection Report",
          "Delivery Status"
        ]
      };
    }
    if (role === "VOLUNTEER" || path.startsWith("/volunteer")) {
      return {
        title: "Volunteer Suggestions",
        items: [
          "Accept Assignment",
          "Navigation",
          "Inspection Form",
          "Pickup",
          "Delivery",
          "Live Tracking"
        ]
      };
    }
    if (role === "ADMIN" || path.startsWith("/admin")) {
      return {
        title: "Admin Suggestions",
        items: [
          "Verify NGO",
          "Manage Users",
          "Reports",
          "Analytics",
          "Fraud Detection"
        ]
      };
    }
    if (path.startsWith("/login")) {
      return {
        title: "Login Suggestions",
        items: [
          "How do I login?",
          "Forgot Password",
          "Reset Password"
        ]
      };
    }
    if (path.startsWith("/register")) {
      return {
        title: "Register Suggestions",
        items: [
          "Which role should I select?",
          "How do NGOs register?",
          "What documents are required?"
        ]
      };
    }
    return {
      title: "Landing Page Suggestions",
      items: [
        "What is FoodBridge AI?",
        "How does the platform work?",
        "How do I register?",
        "What are the available roles?",
        "Register",
        "Login",
        "Learn More"
      ]
    };
  };
  const suggestions = getContextSuggestions();
  const getBadgeLabel = () => {
    if (user?.role) return `${user.role} MODE`;
    if (location.pathname.startsWith("/login")) return "LOGIN ASSIST";
    if (location.pathname.startsWith("/register")) return "REGISTER ASSIST";
    return "GUEST MODE";
  };
  return <div
    className="fixed bottom-20 right-5 w-96 max-w-[calc(100vw-2.5rem)] h-[550px] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden z-50 transition-all duration-300"
    id="foodbridge-chat-panel"
  >
      {
    /* Header */
  }
      <div className="bg-slate-950 px-4.5 py-3.5 text-white flex items-center justify-between border-b border-slate-800 shadow-sm shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/30 shrink-0">
            <Bot className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                FoodBridge AI Assistant
              </h3>
            </div>
            <span className="text-[9px] text-emerald-400 font-mono font-bold uppercase tracking-wide block mt-0.5">
              {getBadgeLabel()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
    onClick={() => dispatch(clearChatHistory())}
    title="Reset Chat Conversation"
    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
  >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
    onClick={() => dispatch(toggleChatWindow())}
    title="Close Assistant"
    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
  >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* Body Area */
  }
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50 space-y-3.5">
        {messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)}

        {loading && <div className="flex gap-2 items-center text-[10.5px] font-semibold text-emerald-700 bg-emerald-50/80 border border-emerald-200/60 px-3.5 py-2.5 rounded-2xl max-w-max shadow-3xs animate-pulse">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            <span>AI Assistant is generating response...</span>
          </div>}

        {error && <div className="flex gap-2 items-start text-[10.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl p-3 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>Note: Local smart assistant mode active. {error}</span>
          </div>}
        
        <div ref={messagesEndRef} />
      </div>

      {
    /* Role / Page Context Suggestion Chips */
  }
      <div className="bg-white border-t border-slate-100 p-3 space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] text-slate-500 font-extrabold uppercase tracking-wider block">
            {suggestions.title}:
          </span>
          <span className="text-[9px] text-emerald-600 font-bold flex items-center gap-0.5">
            <Sparkles className="w-2.5 h-2.5" /> Quick Prompts
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
          {suggestions.items.map((item, id) => <button
    key={id}
    onClick={() => handleSend(item)}
    className="bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 border border-slate-200/80 hover:border-emerald-300 rounded-xl px-2.5 py-1 text-[10.5px] font-medium transition-all text-left cursor-pointer hover:shadow-2xs active:scale-95"
  >
              {item}
            </button>)}
        </div>
      </div>

      {
    /* Footer input */
  }
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 shrink-0">
        <input
    type="text"
    value={inputValue}
    onChange={(e) => setInputValue(e.target.value)}
    onKeyDown={handleKeyPress}
    placeholder="Ask a question..."
    className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
  />
        <button
    onClick={() => handleSend(inputValue)}
    disabled={!inputValue.trim()}
    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white p-2.5 rounded-xl transition-all flex items-center justify-center cursor-pointer shadow-xs disabled:cursor-not-allowed"
    title="Send Question"
  >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>;
};
export default ChatWindow;
