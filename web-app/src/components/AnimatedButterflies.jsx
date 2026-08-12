import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Distinct butterfly color themes for extra cheerfulness
const BUTTERFLIES_DATA = [
  { id: 1, color1: '#ff4b91', color2: '#ffb200', wingAngle: 35, size: 48, top: '15%', left: '10%', duration: 18, delay: 0 },
  { id: 2, color1: '#00d2ff', color2: '#3a7bd5', wingAngle: 40, size: 42, top: '65%', left: '80%', duration: 22, delay: 2 },
  { id: 3, color1: '#a855f7', color2: '#ec4899', wingAngle: 30, size: 54, top: '40%', left: '88%', duration: 16, delay: 4 },
  { id: 4, color1: '#10b981', color2: '#f59e0b', wingAngle: 38, size: 40, top: '75%', left: '15%', duration: 20, delay: 1 },
  { id: 5, color1: '#f43f5e', color2: '#fbbf24', wingAngle: 32, size: 46, top: '25%', left: '70%', duration: 19, delay: 3 },
];

export default function AnimatedButterflies() {
  const [butterflies, setButterflies] = useState(BUTTERFLIES_DATA);
  const [sparkles, setSparkles] = useState([]);

  // Handle clicking a butterfly -> spawns mini celebration sparkles!
  const handleButterflyClick = (b, e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = rect.left + rect.width / 2;
    const clickY = rect.top + rect.height / 2;

    const newSparkles = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: clickX + (Math.random() * 80 - 40),
      y: clickY + (Math.random() * 80 - 40),
      emoji: ['✨', '🌟', '💖', '🦋', '⭐', '🎉'][Math.floor(Math.random() * 6)],
      scale: Math.random() * 0.6 + 0.8,
    }));

    setSparkles((prev) => [...prev.slice(-20), ...newSparkles]);
  };

  // Remove old sparkles after animation
  useEffect(() => {
    if (sparkles.length === 0) return;
    const timer = setTimeout(() => {
      setSparkles((prev) => prev.slice(4));
    }, 1200);
    return () => clearTimeout(timer);
  }, [sparkles]);

  return (
    <div className="butterflies-container" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9, overflow: 'hidden' }}>
      {/* Animated Butterflies */}
      {butterflies.map((b) => (
        <motion.div
          key={b.id}
          className="butterfly-wrapper"
          style={{
            position: 'absolute',
            top: b.top,
            left: b.left,
            pointerEvents: 'auto',
            cursor: 'pointer',
          }}
          animate={{
            x: [0, 60, -40, 80, -20, 0],
            y: [0, -50, 30, -70, 40, 0],
            rotate: [0, 12, -8, 15, -10, 0],
          }}
          transition={{
            duration: b.duration,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'easeInOut',
            delay: b.delay,
          }}
          onClick={(e) => handleButterflyClick(b, e)}
          whileHover={{ scale: 1.25, rotate: 20 }}
          whileTap={{ scale: 0.8 }}
        >
          <svg
            width={b.size}
            height={b.size}
            viewBox="0 0 100 100"
            className="butterfly-svg"
            style={{ filter: 'drop-shadow(0px 4px 10px rgba(0,0,0,0.3))' }}
          >
            <defs>
              <linearGradient id={`grad-${b.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={b.color1} />
                <stop offset="100%" stopColor={b.color2} />
              </linearGradient>
            </defs>

            {/* Left Wing */}
            <g className="wing wing-left">
              <path
                d="M 50 50 C 10 10, 0 40, 10 60 C 20 75, 45 65, 50 50 Z"
                fill={`url(#grad-${b.id})`}
                opacity="0.9"
              />
              <circle cx="25" cy="35" r="5" fill="#ffffff" opacity="0.6" />
            </g>

            {/* Right Wing */}
            <g className="wing wing-right">
              <path
                d="M 50 50 C 90 10, 100 40, 90 60 C 80 75, 55 65, 50 50 Z"
                fill={`url(#grad-${b.id})`}
                opacity="0.9"
              />
              <circle cx="75" cy="35" r="5" fill="#ffffff" opacity="0.6" />
            </g>

            {/* Body */}
            <ellipse cx="50" cy="50" rx="3" ry="16" fill="#1e293b" />
            <circle cx="50" cy="33" r="4" fill="#0f172a" />
            {/* Antennae */}
            <path d="M 50 31 Q 42 20 38 18" stroke="#0f172a" strokeWidth="2" fill="none" />
            <path d="M 50 31 Q 58 20 62 18" stroke="#0f172a" strokeWidth="2" fill="none" />
          </svg>
        </motion.div>
      ))}

      {/* Burst Sparkles when butterfly clicked */}
      <AnimatePresence>
        {sparkles.map((sp) => (
          <motion.div
            key={sp.id}
            initial={{ opacity: 1, scale: 0.2, x: sp.x, y: sp.y }}
            animate={{ opacity: 0, scale: sp.scale * 1.5, y: sp.y - 40 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            style={{
              position: 'fixed',
              pointerEvents: 'none',
              fontSize: '1.4rem',
              zIndex: 99,
            }}
          >
            {sp.emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
