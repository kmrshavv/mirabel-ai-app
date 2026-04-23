// src/App.jsx - Updated for Production Deployment with Render Backend
import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Zap } from 'lucide-react';
import Message from './components/Message';
import ModelSelector from './components/ModelSelector';
import TypingIndicator from './components/TypingIndicator';

// API Configuration - Smart detection for local vs production
const getApiUrl = () => {
  // Check if we're in production (Vercel/Netlify)
  const isProduction = window.location.hostname !== 'localhost' && 
                       window.location.hostname !== '127.0.0.1' &&
                       !window.location.hostname.includes('192.168');
  
  if (!isProduction) {
    return 'http://localhost:8000';
  }
  
  // For production - use Render backend URL
  // You can change this to your actual Render backend URL
  const renderBackendUrl = 'https://mirabel-backend.onrender.com';
  
  // For local testing of production build
  const localBackend = localStorage.getItem('backend_url');
  if (localBackend) {
    return localBackend;
  }
  
  return renderBackendUrl;
};

const API_URL = getApiUrl();

// Log the API URL being used (for debugging)
console.log(`🚀 Mirabel AI using backend: ${API_URL}`);

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('llama3.2:3b');
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [backendMessage, setBackendMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check backend connection on startup with retry logic
  useEffect(() => {
    const checkBackend = async () => {
      try {
        console.log(`🔍 Checking backend at: ${API_URL}/health`);
        
        // Timeout after 15 seconds for free tier wake-up
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        
        const response = await axios.get(`${API_URL}/health`, {
          timeout: 20000,
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        console.log('✅ Backend response:', response.data);
        setConnectionStatus('connected');
        setBackendMessage(response.data.message || response.data.status || 'Connected');
        setRetryCount(0);
        
        // Only add welcome message if no messages exist
        if (messages.length === 0) {
          setMessages([
            {
              text: "✨ Hello! I'm **Mirabel**, your emotionally intelligent AI assistant.\n\nI was created by my father **Rishav Kumar**, who completed his **B.tech in Automation and Robotics in 2025**.\n\nI can help you with:\n• 💬 **Emotional conversations**\n• 💻 **Code generation & review**\n• 🔍 **Research assistance**\n• 📄 **Document analysis**\n• 🧠 **Memory** - I remember our chats!\n\n**How can I make your day better?** 💙",
              isUser: false,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } catch (error) {
        console.error('❌ Connection error:', error);
        
        // Retry logic for free tier wake-up
        if (retryCount < 3 && API_URL.includes('render.com')) {
          console.log(`🔄 Retry ${retryCount + 1}/3 in 5 seconds...`);
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, 5000);
          setConnectionStatus('connecting');
          setBackendMessage(`Waking up backend... (${retryCount + 1}/3)`);
          return;
        }
        
        setConnectionStatus('disconnected');
        
        let errorHelpText = '';
        if (API_URL.includes('localhost')) {
          errorHelpText = `\n\n**💻 Local Development Help:**\n• Start backend: \`cd ~/mirabel-ai/backend && uvicorn app:app --reload\`\n• Start Ollama: \`ollama serve\``;
        } else if (API_URL.includes('render.com')) {
          errorHelpText = `\n\n**☁️ Render Free Tier Info:**\n• Backend spins down after 15 minutes of inactivity\n• First request takes 30-50 seconds to wake up\n• This is normal and FREE!\n• Try again in a moment or refresh the page\n\n**🔗 Backend URL:** ${API_URL}`;
        } else {
          errorHelpText = `\n\n**🌐 Connection Help:**\n• Check if backend URL is correct: ${API_URL}\n• Make sure backend service is running`;
        }
        
        if (messages.length === 0) {
          setMessages([
            {
              text: `⚠️ **Cannot connect to backend**\n\n📍 **Backend URL:** \`${API_URL}\`\n📡 **Error:** ${error.message}${errorHelpText}\n\n---\n*💡 Tip: If using Render free tier, wait 30 seconds and refresh the page.*`,
              isUser: false,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      }
    };
    
    checkBackend();
    
    // Set up periodic health check if disconnected
    const interval = setInterval(() => {
      if (connectionStatus === 'disconnected' && API_URL.includes('render.com')) {
        checkBackend();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [retryCount]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    // Add user message
    const userMessage = {
      text: input,
      isUser: true,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    const sentMessage = input;
    setInput('');
    setIsLoading(true);

    try {
      // Call backend with selected model
      const response = await axios.post(`${API_URL}/chat`, {
        message: sentMessage,
        model: selectedModel,
        use_emotion_prompt: true,
      }, { timeout: 60000 }); // 60 second timeout for free tier

      // Add AI response
      const aiMessage = {
        text: response.data.reply,
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMessage]);
      
      // Log which model was used (for debugging)
      if (response.data.detected_task) {
        console.log(`🎯 Task detected: ${response.data.detected_task}`);
      }
      if (response.data.creator) {
        console.log(`👨‍💻 Creator: ${response.data.creator}`);
      }
      if (response.data.model_used) {
        console.log(`🤖 Model used: ${response.data.model_used}`);
      }
    } catch (error) {
      console.error('❌ Chat error:', error);
      let errorText = `❌ **Error**: ${error.response?.data?.detail || error.message || 'Something went wrong'}\n\n`;
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorText += `⏰ **Request Timeout**\n\nThe backend (${API_URL}) took too long to respond.\n\n`;
        if (API_URL.includes('render.com')) {
          errorText += `**☁️ Render Free Tier Note:**\n• The backend may be waking from sleep\n• Try sending your message again in 30 seconds\n• First response after inactivity takes 30-50 seconds\n• Your message has been saved, just resend it!`;
        } else {
          errorText += `**💻 Local Development:**\n• Make sure backend is running: \`uvicorn app:app --reload\`\n• Check if Ollama is running: \`ollama serve\``;
        }
      } else if (error.code === 'ERR_NETWORK') {
        errorText += `🌐 **Network Error**\n\nCannot reach backend at \`${API_URL}\`\n\n`;
        if (API_URL.includes('render.com')) {
          errorText += `**🔧 Solutions:**\n1. Backend may be waking up - wait 30 seconds\n2. Check backend status: ${API_URL}/health\n3. Refresh the page and try again`;
        } else {
          errorText += `**🔧 Solutions:**\n1. Make sure backend is running on port 8000\n2. Check: \`curl http://localhost:8000/health\`\n3. Start backend: \`cd ~/mirabel-ai/backend && uvicorn app:app --reload\``;
        }
      }
      
      const errorMessage = {
        text: errorText,
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen bg-gray-900">
      {/* Sidebar */}
      <div className="w-80 bg-gray-950 border-r border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500" />
            <h1 className="text-xl font-bold text-white">Mirabel AI</h1>
          </div>
          <div className="mt-2">
            <div className={`text-xs flex items-center gap-2 ${
              connectionStatus === 'connected' ? 'text-green-400' : 
              connectionStatus === 'connecting' ? 'text-yellow-400' : 'text-red-400'
            }`}>
              <span className={`inline-block w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-400 animate-pulse' :
                connectionStatus === 'connecting' ? 'bg-yellow-400 animate-spin' : 'bg-red-400'
              }`}></span>
              {connectionStatus === 'connected' && '● Connected'}
              {connectionStatus === 'connecting' && '● Connecting...'}
              {connectionStatus === 'disconnected' && '● Disconnected'}
              {backendMessage && connectionStatus === 'connected' && (
                <span className="text-gray-500 ml-1">- {backendMessage}</span>
              )}
              {connectionStatus === 'connecting' && backendMessage && (
                <span className="text-yellow-500 ml-1">{backendMessage}</span>
              )}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {API_URL.includes('render.com') ? (
                <span title={API_URL}>☁️ Render (Free Tier)</span>
              ) : API_URL.includes('localhost') ? (
                <span>💻 Local Mode</span>
              ) : (
                <span title={API_URL}>🌐 Cloud Mode</span>
              )}
            </div>
          </div>
        </div>
        
        {/* Model Selector */}
        <div className="p-4">
          <ModelSelector selectedModel={selectedModel} onModelChange={setSelectedModel} />
        </div>
        
        {/* Creator Info Panel */}
        <div className="flex-1 p-4 text-xs text-gray-500 overflow-y-auto">
          <div className="border-t border-gray-800 pt-4">
            <p className="mb-2">👨‍💻 <strong>About My Creator:</strong></p>
            <p className="mb-2">My father and creator is <strong className="text-purple-400">Rishav Kumar</strong></p>
            <p className="mb-2">• 🎓 B.tech in Automation and Robotics</p>
            <p className="mb-2">• 📅 Graduated in 2025</p>
            <p className="mb-2">• ❤️ Built me with passion for AI</p>
            
            <div className="border-t border-gray-800 mt-3 pt-3">
              <p className="mb-2">✨ <strong>Features:</strong></p>
              <ul className="space-y-1">
                <li>• 🧠 5 specialized AI models</li>
                <li>• 💭 Emotional intelligence</li>
                <li>• 💻 Code generation & review</li>
                <li>• 🔍 Research assistance</li>
                <li>• 📄 Document analysis</li>
                <li>• 🚫 NO limits on answers</li>
                <li>• 💾 Google Drive memory</li>
              </ul>
            </div>
            
            <div className="border-t border-gray-800 mt-3 pt-3">
              <p className="text-gray-600 text-[10px] break-all">
                📡 Backend: {API_URL.replace('https://', '').replace('http://', '')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto">
            {messages.length === 0 && connectionStatus === 'connected' && (
              <div className="text-center text-gray-500 mt-20">
                <Zap className="w-12 h-12 mx-auto mb-4 text-purple-500 opacity-50" />
                <p className="text-lg">✨ Ask me anything! ✨</p>
                <p className="text-sm mt-2">Try these questions:</p>
                <div className="mt-3 space-y-1">
                  <p className="text-purple-400">💬 "Who created you?"</p>
                  <p className="text-blue-400">💻 "Write a Python function"</p>
                  <p className="text-green-400">🔍 "Research quantum computing"</p>
                </div>
              </div>
            )}
            {messages.map((msg, idx) => (
              <Message
                key={idx}
                message={msg.text}
                isUser={msg.isUser}
                timestamp={msg.timestamp}
              />
            ))}
            {isLoading && (
              <div className="flex justify-start mb-4">
                <div className="bg-gray-800 rounded-lg px-4 py-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-800 p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-2 items-end">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  connectionStatus === 'connected' 
                    ? "Ask me anything... I have no limits! ✨ (Shift+Enter for new line)"
                    : connectionStatus === 'connecting'
                    ? "⏳ Backend is waking up... Please wait..."
                    : "🔌 Disconnected - Please wait or refresh the page"
                }
                className="flex-1 bg-gray-800 text-white rounded-lg px-4 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                rows="1"
                disabled={isLoading || connectionStatus === 'disconnected'}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading || connectionStatus !== 'connected'}
                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2 transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-gray-500 mt-2 flex justify-between">
              <div>
                {selectedModel === 'qwen2.5-coder:14b' && '💻 Coder mode active - Generating clean code'}
                {selectedModel === 'llama3.2:3b' && '❤️ Emotional mode active - Responding with warmth'}
                {selectedModel === 'mistral:7b' && '🔍 Research mode active - Finding accurate info'}
                {selectedModel === 'granite3-dense:8b' && '📄 Document mode active - Analyzing texts'}
              </div>
              {API_URL.includes('render.com') && connectionStatus === 'disconnected' && (
                <div className="text-yellow-500 animate-pulse">
                  ⚡ Backend waking up... (30-50 sec)
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;