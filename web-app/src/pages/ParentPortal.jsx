import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Activity, Target, MessageCircle, Users, X, UserPlus, CheckCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import './Dashboard.css';

export default function ParentPortal() {
  const { user, signOut } = useAuthStore();
  
  const [children, setChildren] = useState([
    { id: '1', display_name: 'Alex', email: 'alex@mindgrow.dev' }
  ]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [childEmail, setChildEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState(null);

  const [activity, setActivity] = useState({
    total_builds: 14, quests_completed: 5, last_active: 'Just now'
  });

  const handleLinkChild = async (e) => {
    e.preventDefault();
    setLoading(true);
    setModalMsg(null);
    try {
      const res = await api.linkChild(childEmail);
      setChildren(prev => [...prev, { id: res.child_id || Date.now().toString(), display_name: res.child_name || childEmail }]);
      setModalMsg({ type: 'success', text: res.message || 'Child linked successfully!' });
      setTimeout(() => {
        setIsModalOpen(false);
        setChildEmail('');
        setModalMsg(null);
      }, 1200);
    } catch (err) {
      setModalMsg({ type: 'error', text: err.message || 'Could not link child.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper dashboard-page">
      <header className="glass-panel navbar">
        <div className="navbar-content container">
          <div className="user-info">
            <div className="avatar-circle" style={{ background: 'var(--accent-secondary)' }}>
              {user?.display_name?.charAt(0).toUpperCase() || 'P'}
            </div>
            <div>
              <h2>{user?.display_name || 'Guide Parent'}</h2>
              <span className="text-muted text-sm">Parent Portal</span>
            </div>
          </div>
          <button onClick={signOut} className="btn-icon" title="Log Out">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="container dashboard-main">
        {/* Child Selector */}
        <section className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Users className="text-gradient" size={24} />
            <h3 style={{ fontSize: '1.2rem' }}>Linked Builders</h3>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {children.map(c => (
              <div key={c.id} className="btn-secondary" style={{ borderColor: 'var(--accent-primary)', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                👦 {c.display_name}
              </div>
            ))}
            <button onClick={() => setIsModalOpen(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', padding: '10px 18px' }}>
              <UserPlus size={16} /> Link Child Account
            </button>
          </div>
        </section>

        {/* Activity Stats */}
        <section className="action-grid">
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel action-card">
            <Activity size={32} className="text-warning" style={{ marginBottom: '16px' }} />
            <h3>{activity.total_builds}</h3>
            <p className="text-muted">Total Builds Scanned</p>
          </motion.div>
          
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel action-card">
            <Target size={32} className="text-gradient" style={{ marginBottom: '16px' }} />
            <h3>{activity.quests_completed}</h3>
            <p className="text-muted">Quests Completed</p>
          </motion.div>
          
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel action-card">
            <MessageCircle size={32} color="var(--accent-secondary)" style={{ marginBottom: '16px' }} />
            <h3>AI Dinner Prompts</h3>
            <p className="text-muted">2 Unread Conversation Starters</p>
            <button className="btn-secondary" style={{ marginTop: '16px', width: '100%' }}>View Prompts</button>
          </motion.div>
        </section>
      </main>

      {/* Link Child Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="flex-center" style={{ position: 'fixed', inset: 0, zIndex: 999, background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)' }}>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-panel"
              style={{ width: '90%', maxWidth: '440px', padding: '32px', borderRadius: '24px', background: '#192132' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserPlus size={22} className="text-gradient" /> Link Child Account
                </h3>
                <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleLinkChild}>
                <label className="text-muted text-sm" style={{ display: 'block', marginBottom: '8px' }}>
                  Enter your child's MindGrow email address:
                </label>
                <input
                  type="email"
                  placeholder="child@mindgrow.dev"
                  className="input-glass"
                  value={childEmail}
                  onChange={(e) => setChildEmail(e.target.value)}
                  required
                  style={{ marginBottom: '16px' }}
                />

                {modalMsg && (
                  <div style={{ 
                    padding: '10px 14px', 
                    borderRadius: '8px', 
                    marginBottom: '16px',
                    fontSize: '0.9rem',
                    background: modalMsg.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                    color: modalMsg.type === 'success' ? '#34d399' : '#f87171',
                  }}>
                    {modalMsg.text}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? 'Linking...' : 'Link Child'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
