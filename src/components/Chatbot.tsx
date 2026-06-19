import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Bot, User, Sparkles, Loader2, ArrowRight } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// Clean custom parser to render basic markdown (bold, lists, paragraphs) safely
const renderMarkdown = (text: string) => {
  const lines = text.split('\n');
  return lines.map((line, index) => {
    let cleanLine = line.trim();
    
    // Header check
    if (cleanLine.startsWith('### ')) {
      return (
        <h5 key={index} className="text-xs font-mono font-bold tracking-wider text-rose-500 uppercase mt-2 mb-1">
          {cleanLine.replace('### ', '')}
        </h5>
      );
    }
    if (cleanLine.startsWith('## ')) {
      return (
        <h4 key={index} className="text-sm font-black text-rose-500 font-sans tracking-tight mt-3 mb-1">
          {cleanLine.replace('## ', '')}
        </h4>
      );
    }
    if (cleanLine.startsWith('# ')) {
      return (
        <h3 key={index} className="text-base font-black text-rose-500 font-sans tracking-tight mt-3 mb-1">
          {cleanLine.replace('# ', '')}
        </h3>
      );
    }

    // Bullet list checks
    if (cleanLine.startsWith('* ') || cleanLine.startsWith('- ')) {
      const listContent = cleanLine.substring(2);
      return (
        <ul key={index} className="list-disc pl-4 space-y-1 my-1">
          <li className="text-xs text-neutral-800 dark:text-neutral-200">
            {parseBoldText(listContent)}
          </li>
        </ul>
      );
    }

    // Numbered list check
    if (/^\d+\.\s/.test(cleanLine)) {
      const listContent = cleanLine.replace(/^\d+\.\s/, '');
      return (
        <ol key={index} className="list-decimal pl-4 space-y-1 my-1">
          <li className="text-xs text-neutral-800 dark:text-neutral-200">
            {parseBoldText(listContent)}
          </li>
        </ol>
      );
    }

    // Paragraph
    if (cleanLine === '') {
      return <div key={index} className="h-2" />;
    }

    return (
      <p key={index} className="text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed my-1">
        {parseBoldText(line)}
      </p>
    );
  });
};

const parseBoldText = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-extrabold text-neutral-900 dark:text-white font-mono">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const QUICK_PROMPTS = [
  "How can I stay consistent, Aura?",
  "Recommend a stress-relief habit.",
  "Help me schedule a perfect daily routine."
];

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I am **Aura**, your personal mindfulness companion and habit coach. 🌟\n\nConsistency is the foundation of change. What habit are you cultivating today, or how can I assist you on your journey?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [hasPromptSuggestions, setHasPromptSuggestions] = useState(true);

  const threadEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bot message
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [messages, isOpen, isTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setHasPromptSuggestions(false);

    try {
      // API call to Express proxy
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: textToSend,
          history: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          }))
        }),
      });

      const data = await response.json();
      
      if (response.ok && data.reply) {
        setMessages(prev => [...prev, {
          id: Math.random().toString(36).substring(7),
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        throw new Error(data.error || 'Unknown response payload error');
      }
    } catch (err: any) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: "⚠️ **System Sync Pause**\n\nI couldn't contact the AI Core. Please ensure that you have configured your `GEMINI_API_KEY` in the AI Studio platform Secrets dashboard.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickPromptClick = (prompt: string) => {
    handleSendMessage(prompt);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* 1. Chat Widget Window Drawer */}
      {isOpen && (
        <div 
          className="w-80 h-[480px] bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-900 rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-scale-up mb-4"
          style={{ transformOrigin: 'bottom right' }}
          id="gemini_chatbot_window"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-rose-500 to-rose-650 p-4 shrink-0 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-extrabold text-xs tracking-wider uppercase font-mono text-white">Aura</span>
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <span className="text-[9px] font-mono font-medium text-rose-100 uppercase tracking-widest block leading-none">Mindfulness Coach</span>
              </div>
            </div>
            
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-rose-100 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Conversation Thread Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50/50 dark:bg-black/10 select-text">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex gap-2 w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {/* Robot Avatar */}
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                )}

                {/* Message Bubble */}
                <div className="max-w-[80%] flex flex-col gap-0.5">
                  <div 
                    className={`p-3 rounded-2xl text-xs shadow-sm border ${
                      msg.role === 'user'
                        ? 'bg-rose-500 text-white rounded-tr-none border-rose-600'
                        : 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 rounded-tl-none border-neutral-150 dark:border-neutral-850'
                    }`}
                  >
                    {msg.role === 'user' ? msg.content : renderMarkdown(msg.content)}
                  </div>
                  <span className={`text-[8px] font-mono font-semibold text-neutral-400 px-1 mt-0.5 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {/* Thinking / Typing Indicators */}
            {isTyping && (
              <div className="flex gap-2 w-full justify-start">
                <div className="w-6 h-6 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 flex items-center justify-center shrink-0">
                  <Loader2 className="w-3.5 h-3.5 text-rose-500 animate-spin" />
                </div>
                <div className="bg-white dark:bg-neutral-900 p-3 rounded-2xl rounded-tl-none text-xs border border-neutral-150 dark:border-neutral-850 shadow-sm flex items-center gap-1 text-neutral-400 font-mono">
                  <span>Aura is channeling guidance...</span>
                </div>
              </div>
            )}
            
            <div ref={threadEndRef} />
          </div>

          {/* Quick Prompt suggestions block */}
          {hasPromptSuggestions && (
            <div className="p-3 bg-neutral-50 dark:bg-neutral-950 border-t border-neutral-150 dark:border-neutral-910 shrink-0">
              <span className="text-[9px] font-black tracking-widest uppercase text-neutral-400 font-mono block mb-1.5">Suggested Prompts</span>
              <div className="flex flex-col gap-1">
                {QUICK_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleQuickPromptClick(prompt)}
                    className="w-full text-left bg-white hover:bg-rose-50 border border-neutral-200 hover:border-rose-300 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:border-neutral-800 p-1.5 rounded-lg text-[10px] font-bold text-neutral-600 hover:text-rose-500 dark:text-neutral-350 dark:hover:text-white transition truncate cursor-pointer flex items-center justify-between"
                  >
                    <span>{prompt}</span>
                    <ArrowRight className="w-3 h-3 text-rose-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat Input form */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(input);
            }}
            className="p-3 border-t border-neutral-200 dark:border-neutral-900 bg-white dark:bg-neutral-950 shrink-0 flex gap-2"
          >
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send message to Aura..."
              className="flex-1 px-3 py-1.5 text-xs bg-neutral-50 dark:bg-black text-neutral-800 dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500"
            />
            <button 
              type="submit"
              disabled={isTyping || !input.trim()}
              className="p-1.5 px-3 bg-rose-500 hover:bg-rose-600 disabled:bg-neutral-350 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-md shadow-rose-500/10 cursor-pointer active:scale-95 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* 2. Chatbot floating circular toggle action bubble button */}
      <button 
        id="gemini_chatbot_bubble"
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-xl select-none transition-all duration-300 active:scale-90 cursor-pointer group hover:rotate-6 scale-100"
      >
        {isOpen ? (
          <X className="w-5 h-5 text-white" />
        ) : (
          <div className="relative">
            <MessageSquare className="w-5 h-5 text-white" />
            <Sparkles className="w-3 h-3 text-amber-300 absolute -top-1.5 -right-1.5 animate-pulse" />
          </div>
        )}
      </button>
    </div>
  );
}
