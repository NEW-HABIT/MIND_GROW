import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SparkleTrail() {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    let lastTime = 0;
    const handleMove = (e) => {
      const now = Date.now();
      if (now - lastTime < 100) return; // Throttle to prevent lag
      lastTime = now;

      const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : null);
      const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : null);

      if (clientX === null || clientY === null) return;

      const newParticle = {
        id: Math.random(),
        x: clientX,
        y: clientY,
        size: Math.floor(Math.random() * 12 + 10),
        color: ['#ff4b91', '#00d2ff', '#a855f7', '#fbbf24', '#10b981'][Math.floor(Math.random() * 5)],
        char: ['✨', '⭐', '🌸', '💫'][Math.floor(Math.random() * 4)],
      };

      setParticles((prev) => [...prev.slice(-12), newParticle]);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('touchmove', handleMove);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
    };
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 999 }}>
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0.9, scale: 0.5, x: p.x - 10, y: p.y - 10 }}
            animate={{ opacity: 0, scale: 1.4, y: p.y - 25, rotate: 45 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              pointerEvents: 'none',
              fontSize: `${p.size}px`,
              textShadow: `0 0 8px ${p.color}`,
            }}
          >
            {p.char}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
