import { MessageSquare } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store";
import { toggleChatWindow } from "./chatbotSlice";
import ChatWindow from "./ChatWindow";
export const ChatWidget = () => {
  const dispatch = useAppDispatch();
  const { isOpen } = useAppSelector((state) => state.chatbot);
  return <div id="foodbridge-chatbot-widget-container" className="relative">
      {
    /* Expanded Chat Log Panel */
  }
      <ChatWindow />

      {
    /* Main Floating Trigger Button */
  }
      <button
    onClick={() => dispatch(toggleChatWindow())}
    className={`fixed bottom-5 right-5 h-12 w-12 rounded-full cursor-pointer flex items-center justify-center shadow-lg transition-all duration-300 z-50 ${isOpen ? "bg-accent hover:bg-orange-600 scale-95 rotate-90" : "bg-primary hover:bg-primary-hover hover:scale-105"}`}
    title="Open FoodBridge Assistant"
    id="foodbridge-chat-trigger"
  >
        {isOpen ? <span className="text-white font-bold text-lg">✕</span> : <div className="relative">
            <MessageSquare className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-450 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
            </span>
          </div>}
      </button>
    </div>;
};
export default ChatWidget;
