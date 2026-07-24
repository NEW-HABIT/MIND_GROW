import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Sparkles, User, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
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
      // Error is handled by store and displayed below
    }
  };

  return (
    <div className="page-wrapper flex-center auth-page">
      <div className="auth-background-effects">
        <div className="glow glow-1 animate-pulse-glow" />
        <div className="glow glow-2 animate-pulse-glow" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel auth-container"
      >
        <div className="auth-header">
          <div className="logo-container">
            <Bot size={32} className="logo-icon" />
          </div>
          <h1 className="text-gradient">MindGrow</h1>
          <p className="auth-subtitle">
            {isLogin ? 'Welcome back to the digital universe.' : 'Start your building journey.'}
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
                
                <div className="role-selector">
                  <button
                    type="button"
                    className={`role-btn ${role === 'child' ? 'active' : ''}`}
                    onClick={() => setRole('child')}
                  >
                    <Sparkles size={18} /> Builder (Child)
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${role === 'parent' ? 'active' : ''}`}
                    onClick={() => setRole('parent')}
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
          />
          
          <input
            type="password"
            placeholder="Password"
            className="input-glass"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="btn-primary auth-submit" disabled={isLoading}>
            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="auth-toggle">
          <span className="text-muted">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
          </span>
          <button type="button" onClick={() => setIsLogin(!isLogin)} className="toggle-btn text-gradient">
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
