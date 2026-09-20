import { Bot, User } from "lucide-react";
export const MessageBubble = ({ message }) => {
  const isBot = message.sender === "bot";
  const d = new Date(message.timestamp);
  const formattedTime = !isNaN(d.getTime()) ? d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  }) : "N/A";
  return <div
    className={`flex w-full gap-2.5 my-2.5 ${isBot ? "justify-start" : "justify-end"}`}
    id={`chat-msg-${message.id}`}
  >
      {isBot && <div className="w-7 h-7 rounded-full bg-[#E8F5E9] hover:bg-[#C8E6C9] flex items-center justify-center shrink-0 border border-[#A5D6A7]">
          <Bot className="w-4 h-4 text-primary" />
        </div>}

      <div className="flex flex-col max-w-[80%]">
        <div
    className={`px-3.5 py-2.5 rounded-lg text-xs leading-relaxed shadow-3xs ${isBot ? "bg-[#F5F5F5] text-gray-800 border border-gray-200 rounded-tl-none" : "bg-primary text-white rounded-tr-none"}`}
  >
          {
    /* Custom paragraph spacing rendering */
  }
          <div className="space-y-1">
            {message.text.split("\n").map((para, idx) => <p key={idx}>{para}</p>)}
          </div>
        </div>
        
        <span
    className={`text-[9px] text-gray-400 font-mono mt-1 ${isBot ? "text-left" : "text-right"}`}
  >
          {formattedTime}
        </span>
      </div>

      {!isBot && <div className="w-7 h-7 rounded-full bg-[#E3F2FD] hover:bg-[#BBDEFB] flex items-center justify-center shrink-0 border border-[#90CAF9]">
          <User className="w-4 h-4 text-secondary" />
        </div>}
    </div>;
};
export default MessageBubble;
