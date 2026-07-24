import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, MicOff, Activity } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import './EchoChat.css';

export default function EchoChat() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState([
    { type: 'echo_reply', text: "Hi! I'm Echo. What are you building today?" }
  ]);
  const [status, setStatus] = useState('Connecting...');
  
  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    // Connect WebSocket
    const ws = new WebSocket(api.getEchoWsUrl());
    wsRef.current = ws;

    ws.onopen = () => setStatus('Connected');
    ws.onclose = () => setStatus('Disconnected');
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'echo_reply') {
          setMessages(prev => [...prev, data]);
          // If we have audio base64, play it
          if (data.audio) {
            const audioSrc = `data:audio/wav;base64,${data.audio}`;
            const audio = new Audio(audioSrc);
            audio.play().catch(e => console.error("Audio play error", e));
          }
        }
      } catch (err) {
        console.error("WS Parse error", err);
      }
    };

    return () => {
      ws.close();
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const toggleRecording = async () => {
    if (isRecording) {
      // Stop recording
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setStatus('Processing...');
    } else {
      // Start recording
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
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
            const base64Audio = reader.result.split(',')[1];
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({
                type: 'audio',
                data: base64Audio,
                child_id: user.id
              }));
              setStatus('Connected');
            }
          };
          // Stop mic tracks
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
        setStatus('Listening...');
      } catch (err) {
        console.error("Mic error:", err);
        alert('Microphone access denied or unavailable.');
      }
    }
  };

  return (
    <div className="page-wrapper echo-page">
      <header className="glass-panel echo-header">
        <button onClick={() => navigate('/dashboard')} className="btn-icon">
          <X size={24} />
        </button>
        <div className="header-title">
          <Activity size={20} className="text-secondary" />
          <h3>Comlink to Echo</h3>
        </div>
        <div className="status-badge">
          {status}
        </div>
      </header>

      <main className="chat-viewport container">
        <div className="chat-messages">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={idx}
                className={`chat-bubble ${msg.type === 'user' ? 'user-bubble' : 'echo-bubble glass-panel'}`}
              >
                {msg.text}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        
        <div className="mic-container">
          <button 
            onClick={toggleRecording} 
            className={`btn-mic ${isRecording ? 'recording pulse-glow' : ''}`}
          >
            {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
          </button>
          <p className="text-muted mt-2">
            {isRecording ? 'Tap to send' : 'Tap to speak'}
          </p>
        </div>
      </main>
    </div>
  );
}
