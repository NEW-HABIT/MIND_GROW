import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Sparkles, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import AnimatedButterflies from '../components/AnimatedButterflies';
import SparkleTrail from '../components/SparkleTrail';
import './Auth.css';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('child'); // 'parent' or 'child'
  
  const { signIn, signUp, isLoading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await signIn(email, password);
      } else {
        await signUp(email, password, displayName, role);
      }
      navigate('/dashboard');
    } catch (err) {
      // Error is stored in useAuthStore
    }
  };

  return (
    <div className="page-wrapper flex-center auth-page" style={{ position: 'relative', overflow: 'hidden' }}>
      <AnimatedButterflies />
      <SparkleTrail />

      <div className="auth-background-effects">
        <div className="glow glow-1 animate-pulse-glow" />
        <div className="glow glow-2 animate-pulse-glow" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel auth-container joyful-card"
        style={{ zIndex: 10, border: '2px solid rgba(236, 72, 153, 0.3)' }}
      >
        <div className="auth-header">
          <div className="logo-container" style={{ background: 'linear-gradient(135deg, #ec4899, #6366f1)' }}>
            <Bot size={32} className="logo-icon" color="#fff" />
          </div>
          <h1 className="text-gradient">MindGrow 🦋</h1>
          <p className="auth-subtitle">
            {isLogin ? 'Welcome back to your creative universe!' : 'Start your awesome building journey today!'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="form-group"
              >
                <input
                  type="text"
                  placeholder="Display Name"
                  className="input-glass"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required={!isLogin}
                />
                
                <div className="role-selector" style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`role-btn ${role === 'child' ? 'active' : ''}`}
                    onClick={() => setRole('child')}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <Sparkles size={18} /> Builder (Child) 🦋
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${role === 'parent' ? 'active' : ''}`}
                    onClick={() => setRole('parent')}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <Shield size={18} /> Guide (Parent)
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <input
            type="email"
            placeholder="Email Address"
            className="input-glass"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ marginTop: '12px' }}
          />
          
          <input
            type="password"
            placeholder="Password"
            className="input-glass"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ marginTop: '12px' }}
          />

          {error && <div className="error-message" style={{ color: '#ef4444', fontSize: '0.9rem', marginTop: '8px' }}>{error}</div>}

          <button type="submit" className="btn-primary auth-submit" disabled={isLoading} style={{ width: '100%', marginTop: '20px' }}>
            {isLoading ? 'Connecting...' : (isLogin ? 'Sign In 🚀' : 'Create Account ✨')}
          </button>
        </form>

        <div className="auth-toggle" style={{ marginTop: '20px', textAlign: 'center' }}>
          <span className="text-muted">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
          </span>
          <button type="button" onClick={() => setIsLogin(!isLogin)} className="toggle-btn text-gradient" style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
