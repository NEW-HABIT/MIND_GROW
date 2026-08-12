import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, MessageCircle, X, Volume2 } from 'lucide-react';

const BUILDER_TIPS = [
  "Fluttery says: Triangles are the strongest shape in architecture! 📐✨",
  "Fluttery says: Keep building higher! Wide bases make tall towers super steady! 🏰",
  "Fluttery says: Scan your creation to earn XP and level up your builder badge! 🌟",
  "Fluttery says: Tell Echo all about what you built today! 🎙️🤖",
  "Fluttery says: You're an amazing builder! What will you create next? 🚀",
  "Fluttery says: Rainbow colors make every build shine like magic! 🌈🎨",
];

export default function MascotFluttery() {
  const [isOpen, setIsOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  const handleNextTip = () => {
    setTipIndex((prev) => (prev + 1) % BUILDER_TIPS.length);
    // Optional TTS speech
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(BUILDER_TIPS[(tipIndex + 1) % BUILDER_TIPS.length]);
      utterance.pitch = 1.3;
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="mascot-widget" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 100 }}>
      {/* Speech Bubble */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="glass-panel mascot-bubble"
            style={{
              marginBottom: '12px',
              padding: '16px 20px',
              maxWidth: '280px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
              border: '2px solid rgba(236, 72, 153, 0.4)',
              boxShadow: '0 10px 30px rgba(236, 72, 153, 0.25)',
              color: '#ffffff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 700, color: '#ec4899', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={16} /> Fluttery Mascot
              </span>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>
            
            <p style={{ fontSize: '0.95rem', lineHeight: '1.4', marginBottom: '12px' }}>
              {BUILDER_TIPS[tipIndex]}
            </p>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleNextTip}
                className="btn-primary"
                style={{
                  fontSize: '0.8rem',
                  padding: '6px 14px',
                  background: 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)',
                  borderRadius: '12px',
                }}
              >
                Next Tip 🦋
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Mascot Button */}
      <motion.button
        whileHover={{ scale: 1.15, rotate: 10 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) handleNextTip();
        }}
        className="mascot-button"
        style={{
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #ff4b91 0%, #ec4899 50%, #a855f7 100%)',
          border: '3px solid #ffffff',
          boxShadow: '0 8px 24px rgba(236, 72, 153, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '1.8rem',
        }}
        title="Talk to Fluttery the Butterfly!"
      >
        🦋
      </motion.button>
    </div>
  );
}
