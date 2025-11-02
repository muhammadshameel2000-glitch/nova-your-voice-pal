import { motion } from "framer-motion";
import { Bot, User } from "lucide-react";

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
}

const ChatMessage = ({ role, content }: ChatMessageProps) => {
  const isUser = role === 'user';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}
    >
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
        isUser ? 'bg-secondary' : 'bg-primary/20 glow-cyan'
      }`}>
        {isUser ? (
          <User className="w-5 h-5 text-foreground" />
        ) : (
          <Bot className="w-5 h-5 text-primary" />
        )}
      </div>
      
      <div className={`max-w-[70%] rounded-2xl p-4 ${
        isUser 
          ? 'bg-secondary text-foreground' 
          : 'bg-card border border-primary/30 text-foreground'
      }`}>
        <p className="text-sm leading-relaxed">{content}</p>
      </div>
    </motion.div>
  );
};

export default ChatMessage;
