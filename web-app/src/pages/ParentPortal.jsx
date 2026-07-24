import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LogOut, Activity, Target, MessageCircle, Users } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import './Dashboard.css'; // Reusing dashboard styles

export default function ParentPortal() {
  const { user, signOut } = useAuthStore();
  
  // Mocks for now since we don't have the parent endpoints in `api.js` fully wired up yet,
  // but we can wire them easily. Let's use hardcoded states for the skeleton to ensure rapid testing.
  
  const [children, setChildren] = useState([
    { id: '1', display_name: 'Alex', role: 'child' }
  ]);
  const [activity, setActivity] = useState({
    total_builds: 14, quests_completed: 5, last_active: 'Just now'
  });

  return (
    <div className="page-wrapper dashboard-page">
      <header className="glass-panel navbar">
        <div className="navbar-content container">
          <div className="user-info">
            <div className="avatar-circle" style={{ background: 'var(--accent-secondary)' }}>
              {user?.display_name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2>{user?.display_name}</h2>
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
        <section className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Users className="text-gradient" />
            <h3 style={{ fontSize: '1.2rem' }}>Linked Builders</h3>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {children.map(c => (
              <div key={c.id} className="btn-secondary" style={{ borderColor: 'var(--accent-primary)', background: 'rgba(99, 102, 241, 0.1)' }}>
                {c.display_name}
              </div>
            ))}
            <button className="btn-secondary">+ Link Child</button>
          </div>
        </section>

        {/* Activity Stats */}
        <section className="action-grid">
          <motion.div className="glass-panel action-card">
            <Activity size={32} className="text-warning" style={{ marginBottom: '16px' }} />
            <h3>{activity.total_builds}</h3>
            <p className="text-muted">Total Builds Scanned</p>
          </motion.div>
          
          <motion.div className="glass-panel action-card">
            <Target size={32} className="text-gradient" style={{ marginBottom: '16px' }} />
            <h3>{activity.quests_completed}</h3>
            <p className="text-muted">Quests Completed</p>
          </motion.div>
          
          <motion.div className="glass-panel action-card">
            <MessageCircle size={32} color="var(--accent-secondary)" style={{ marginBottom: '16px' }} />
            <h3>AI Prompts</h3>
            <p className="text-muted">2 Unread Dinner Table Prompts</p>
            <button className="btn-secondary" style={{ marginTop: '16px', width: '100%' }}>View Prompts</button>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
