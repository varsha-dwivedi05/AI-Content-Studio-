import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChatBubbleLeftIcon, 
  XMarkIcon,
  PaperAirplaneIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      text: "👋 Hi! I'm your AI Assistant! How can I help you today?", 
      isBot: true,
      timestamp: new Date().toLocaleTimeString()
    },
    { 
      id: 2, 
      text: "You can ask me about generating text, images, videos, or using the studio!", 
      isBot: true,
      timestamp: new Date().toLocaleTimeString()
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 300);
    }
  }, [isOpen]);

  // Knowledge base for the assistant
  const knowledgeBase = {
    'text': 'To generate text, select the "Text" tab, enter your prompt, adjust temperature (0.7 for creative, 0.3 for precise), and click Generate. You can create stories, articles, code, and poems!',
    'image': 'For images, choose the "Image" tab, describe what you want in detail, select a style (realistic, artistic, cartoon), and generate. The image will appear in 8-12 seconds!',
    'video': 'Video generation works similarly - select "Video", describe your scene, and wait 15 - 20 seconds. Your video will be generated and you can download it!',
    'login': 'Use username "testuser" and password "password123" to test, or create your own account! After login, you stay logged in until you logout.',
    'history': 'Your generations are saved in history. Click the clock icon to view, download, or favorite your past creations!',
    'download': 'Every generation has a download button. Click it to save your text, image, or video to your computer.',
    'voice': 'Click the microphone button next to the prompt to use voice input! Speak your prompt instead of typing.',
    'favorite': 'Mark generations as favorites by clicking the heart icon. View all favorites in the history sidebar.',
    'help': 'I can help with: text generation, image creation, video generation, login issues, history, downloads, voice input, and favorites!',
    'default': "I'm not sure about that. Try asking about: text, image, video, login, history, download, voice, or favorites!"
  };

  // Generate response based on user input
  const getResponse = (userMessage) => {
    const lowercaseMsg = userMessage.toLowerCase();
    
    if (lowercaseMsg.includes('text') || lowercaseMsg.includes('write') || lowercaseMsg.includes('story')) {
      return knowledgeBase.text;
    } else if (lowercaseMsg.includes('image') || lowercaseMsg.includes('picture') || lowercaseMsg.includes('photo') || lowercaseMsg.includes('draw') || lowercaseMsg.includes('create image')) {
      return knowledgeBase.image;
    } else if (lowercaseMsg.includes('video') || lowercaseMsg.includes('movie') || lowercaseMsg.includes('clip') || lowercaseMsg.includes('create video')) {
      return knowledgeBase.video;
    } else if (lowercaseMsg.includes('login') || lowercaseMsg.includes('sign in') || lowercaseMsg.includes('password') || lowercaseMsg.includes('account') || lowercaseMsg.includes('testuser')) {
      return knowledgeBase.login;
    } else if (lowercaseMsg.includes('history') || lowercaseMsg.includes('past') || lowercaseMsg.includes('previous') || lowercaseMsg.includes('saved')) {
      return knowledgeBase.history;
    } else if (lowercaseMsg.includes('download') || lowercaseMsg.includes('save') || lowercaseMsg.includes('get file')) {
      return knowledgeBase.download;
    } else if (lowercaseMsg.includes('voice') || lowercaseMsg.includes('speak') || lowercaseMsg.includes('microphone') || lowercaseMsg.includes('mic') || lowercaseMsg.includes('talk')) {
      return knowledgeBase.voice;
    } else if (lowercaseMsg.includes('favorite') || lowercaseMsg.includes('heart') || lowercaseMsg.includes('star') || lowercaseMsg.includes('like')) {
      return knowledgeBase.favorite;
    } else if (lowercaseMsg.includes('help') || lowercaseMsg.includes('how') || lowercaseMsg.includes('what') || lowercaseMsg.includes('can you') || lowercaseMsg.includes('support')) {
      return knowledgeBase.help;
    } else if (lowercaseMsg.includes('hi') || lowercaseMsg.includes('hello') || lowercaseMsg.includes('hey') || lowercaseMsg.includes('good morning') || lowercaseMsg.includes('good afternoon')) {
      return "👋 Hello! How can I assist you with AI Content Studio today?";
    } else if (lowercaseMsg.includes('thank') || lowercaseMsg.includes('thanks') || lowercaseMsg.includes('appreciate')) {
      return "You're welcome! 😊 Let me know if you need anything else!";
    } else if (lowercaseMsg.includes('bye') || lowercaseMsg.includes('goodbye') || lowercaseMsg.includes('see you')) {
      return "👋 Goodbye! Feel free to come back if you need help!";
    } else {
      return knowledgeBase.default;
    }
  };

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      text: inputMessage,
      isBot: false,
      timestamp: new Date().toLocaleTimeString()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    
    // Show typing indicator
    setIsTyping(true);

    // Generate bot response after delay
    setTimeout(() => {
      const botResponse = {
        id: messages.length + 2,
        text: getResponse(inputMessage),
        isBot: true,
        timestamp: new Date().toLocaleTimeString()
      };
      
      setMessages(prev => [...prev, botResponse]);
      setIsTyping(false);
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      { 
        id: 1, 
        text: "👋 Hi! I'm your AI Assistant! How can I help you today?", 
        isBot: true,
        timestamp: new Date().toLocaleTimeString()
      },
      { 
        id: 2, 
        text: "You can ask me about generating text, images, videos, or using the studio!", 
        isBot: true,
        timestamp: new Date().toLocaleTimeString()
      },
    ]);
    toast.success('Chat cleared!');
  };

  return (
    <>
      {/* Assistant Avatar Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 group"
        aria-label="Open AI Assistant"
      >
        <div className="relative">
          {/* Pulsing background effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-pink-500 rounded-full animate-ping opacity-20" />
          
          {/* Main avatar */}
          <div className="relative w-14 h-14 rounded-full bg-gradient-to-r from-primary-500 to-pink-500 p-[2px] animate-float shadow-2xl">
            <div className="w-full h-full rounded-full bg-dark-300 flex items-center justify-center">
              <span className="text-2xl">🤖</span>
            </div>
          </div>

          {/* Notification dot for unread messages */}
          {!isOpen && messages.length > 2 && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-dark-300" />
          )}
        </div>

        {/* Tooltip on hover */}
        <div className="absolute -top-12 right-0 bg-white/10 backdrop-blur-lg rounded-lg px-3 py-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
          <p className="text-sm text-white">Ask me anything! 💬</p>
        </div>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: "spring", damping: 20 }}
            className="fixed bottom-24 right-6 w-96 glass-card-premium z-50 overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-pink-600 p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                    <span className="text-xl">🤖</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">AI Assistant</h3>
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                      <p className="text-xs text-white/70">Online</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={clearChat}
                    className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                    title="Clear chat"
                  >
                    <span className="text-sm">🗑️</span>
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="h-96 overflow-y-auto p-4 space-y-3 bg-dark-300/50">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, x: msg.isBot ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-2xl ${
                      msg.isBot
                        ? 'bg-white/10 rounded-tl-none'
                        : 'bg-gradient-to-r from-primary-600 to-pink-600 rounded-tr-none'
                    }`}
                  >
                    <p className="text-sm text-white">{msg.text}</p>
                    <p className="text-[10px] text-white/50 mt-1">
                      {msg.timestamp}
                    </p>
                  </div>
                </motion.div>
              ))}
              
              {/* Typing indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-white/10 rounded-2xl rounded-tl-none p-3">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-white/10 bg-dark-300">
              <div className="flex items-center space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 transition-colors"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim()}
                  className="p-2 bg-gradient-to-r from-primary-600 to-pink-600 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PaperAirplaneIcon className="h-5 w-5" />
                </button>
              </div>
              
              {/* Quick action buttons */}
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  onClick={() => setInputMessage('How do I generate text?')}
                  className="text-xs px-2 py-1 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
                >
                  📝 Text help
                </button>
                <button
                  onClick={() => setInputMessage('How do I create images?')}
                  className="text-xs px-2 py-1 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
                >
                  🎨 Image help
                </button>
                <button
                  onClick={() => setInputMessage('How do I make videos?')}
                  className="text-xs px-2 py-1 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
                >
                  🎬 Video help
                </button>
                <button
                  onClick={() => setInputMessage('What can you help with?')}
                  className="text-xs px-2 py-1 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
                >
                  ❓ Help
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIAssistant;