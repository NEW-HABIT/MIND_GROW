import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, MicOff, Send, Sparkles, Bot } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import AnimatedButterflies from '../components/AnimatedButterflies';
import './EchoChat.css';

const QUICK_PROMPTS = [
  "Give me a fun building challenge! 🏆",
  "How can I make my build super tall? 🏰",
  "Tell me a magical story about my build! 🚀",
  "What is your favorite color butterfly? 🦋",
];

export default function EchoChat() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [isRecording, setIsRecording] = useState(false);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([
    { type: 'echo_reply', text: "Hi! I'm Echo, your AI building buddy! 🦋 What awesome creation are we making today?" }
  ]);
  const [status, setStatus] = useState('Connecting...');
  
  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.2;
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    // Connect WebSocket with error safety
    let ws;
    try {
      ws = new WebSocket(api.getEchoWsUrl());
      wsRef.current = ws;

      ws.onopen = () => setStatus('Connected 🟢');
      ws.onclose = () => setStatus('Offline Mode 🟡');
      ws.onerror = () => setStatus('Ready');
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'echo_reply' || data.text || data.echo_text) {
            const replyText = data.text || data.echo_text || data.echo_reply || "That sounds amazing!";
            setMessages(prev => [...prev, { type: 'echo_reply', text: replyText }]);
            
            if (data.audio) {
              const audioSrc = `data:audio/wav;base64,${data.audio}`;
              const audio = new Audio(audioSrc);
              audio.play().catch(e => speakText(replyText));
            } else {
              speakText(replyText);
            }
          }
        } catch (err) {
          console.error("WS Parse error", err);
        }
      };
    } catch (err) {
      setStatus('Ready');
    }

    return () => {
      if (ws) ws.close();
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const sendTextMessage = (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    // Add user message to UI
    setMessages(prev => [...prev, { type: 'user', text }]);
    setInputText('');

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'text',
        text: text,
        child_id: user?.id || 'demo-child'
      }));
    } else {
      // Friendly local fallback response if backend echo server is offline
      setTimeout(() => {
        const fallbacks = [
          `That sounds like a super creative idea! 🌟 Have you tried adding wide arches or bright colors?`,
          `I love that idea! 🏰 You could combine triangles and squares for extra stability!`,
          `Wow, you're a genius builder! 🚀 Don't forget to scan it so we can calculate your XP!`,
          `Butterflies love colorful creations! 🦋 Keep up the awesome work!`,
        ];
        const randomReply = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        setMessages(prev => [...prev, { type: 'echo_reply', text: randomReply }]);
        speakText(randomReply);
      }, 700);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
      setIsRecording(false);
      setStatus('Processing voice...');
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          setMessages(prev => [...prev, { type: 'user', text: "🎙️ Voice Audio Message" }]);

          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
            const base64Audio = reader.result.split(',')[1];
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({
                type: 'audio',
                data: base64Audio,
                child_id: user?.id || 'demo-child'
              }));
              setStatus('Connected 🟢');
            } else {
              setTimeout(() => {
                const text = "Voice received! You are an awesome builder! 🚀";
                setMessages(prev => [...prev, { type: 'echo_reply', text }]);
                speakText(text);
                setStatus('Ready');
              }, 800);
            }
          };
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
        setStatus('Listening... 🎙️');
      } catch (err) {
        console.warn("Mic error:", err);
        alert('Microphone not accessible. You can type your message directly!');
      }
    }
  };

  return (
    <div className="page-wrapper echo-page" style={{ position: 'relative', background: '#0b0f19' }}>
      <AnimatedButterflies />

      <header className="glass-panel echo-header" style={{ zIndex: 10 }}>
        <button onClick={() => navigate('/dashboard')} className="btn-icon">
          <X size={24} />
        </button>
        <div className="header-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bot size={24} className="text-gradient" />
          <h3>Echo Companion 🦋</h3>
        </div>
        <div className="status-badge" style={{ background: 'rgba(236, 72, 153, 0.2)', padding: '6px 14px', borderRadius: '9999px', fontSize: '0.85rem' }}>
          {status}
        </div>
      </header>

      <main className="chat-viewport container" style={{ zIndex: 10, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
        
        {/* Quick Suggestion Chips */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '12px 0', margin: '0 0 12px' }}>
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => sendTextMessage(prompt)}
              className="btn-secondary"
              style={{ fontSize: '0.85rem', padding: '6px 16px', whiteSpace: 'nowrap', borderRadius: '9999px', borderColor: 'rgba(236, 72, 153, 0.3)' }}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Messages */}
        <div className="chat-messages" style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                key={idx}
                className={`chat-bubble ${msg.type === 'user' ? 'user-bubble' : 'echo-bubble glass-panel'}`}
                style={
                  msg.type === 'user' 
                    ? { background: 'linear-gradient(135deg, #6366f1, #ec4899)', color: '#fff', marginLeft: 'auto', borderRadius: '20px 20px 4px 20px', padding: '12px 20px', maxWidth: '75%', marginBottom: '12px' }
                    : { background: 'rgba(25, 33, 50, 0.8)', border: '1px solid rgba(236, 72, 153, 0.3)', borderRadius: '20px 20px 20px 4px', padding: '14px 20px', maxWidth: '75%', marginBottom: '12px' }
                }
              >
                {msg.text}
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>
        
        {/* Dual Input Controls: Text Bar + Mic Button */}
        <div className="input-controls-bar glass-panel" style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px 16px', margin: '12px 0 24px', borderRadius: '30px' }}>
          <button 
            onClick={toggleRecording} 
            className={`btn-icon ${isRecording ? 'recording pulse-glow' : ''}`}
            style={{ background: isRecording ? '#ec4899' : 'rgba(255,255,255,0.1)', flexShrink: 0 }}
            title={isRecording ? 'Stop Recording' : 'Hold to Speak'}
          >
            {isRecording ? <MicOff size={22} color="#fff" /> : <Mic size={22} />}
          </button>

          <input
            type="text"
            placeholder="Type a message to Echo..."
            className="input-glass"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendTextMessage()}
            style={{ border: 'none', background: 'transparent', padding: '8px 12px' }}
          />

          <button 
            onClick={() => sendTextMessage()} 
            className="btn-primary"
            style={{ padding: '10px 20px', flexShrink: 0, borderRadius: '9999px', display: 'flex', gap: '6px', alignItems: 'center' }}
          >
            <Send size={18} /> Send
          </button>
        </div>
      </main>
    </div>
  );
}
