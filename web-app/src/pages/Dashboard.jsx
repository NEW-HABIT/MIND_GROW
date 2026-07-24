import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import { LogOut, Camera, MessageSquare, Star } from 'lucide-react';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, signOut } = useAuthStore();
  const [activeQuests, setActiveQuests] = useState([]);
  const [buildHistory, setBuildHistory] = useState([]);

  useEffect(() => {
    if (user?.id) {
      api.getActiveQuests(user.id).then(setActiveQuests).catch(console.error);
      api.getBuildHistory(user.id).then(setBuildHistory).catch(console.error);
    }
  }, [user]);

  return (
    <div className="page-wrapper dashboard-page">
      {/* Top Navbar */}
      <header className="glass-panel navbar">
        <div className="navbar-content container">
          <div className="user-info">
            <div className="avatar-circle">
              {user?.display_name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2>{user?.display_name}</h2>
              <span className="text-muted text-sm">Level 5 Builder</span>
            </div>
          </div>
          <button onClick={signOut} className="btn-icon" title="Log Out">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="container dashboard-main">
        {/* Quick Actions */}
        <section className="action-grid">
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel action-card primary-action">
            <div className="action-icon-wrapper camera-bg">
              <Camera size={32} />
            </div>
            <h3>Scan a Build</h3>
            <p className="text-muted">Bring your physical creation into the digital world.</p>
            <button onClick={() => navigate('/scan')} className="btn-primary">Launch Scanner</button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel action-card secondary-action">
            <div className="action-icon-wrapper echo-bg">
              <MessageSquare size={32} />
            </div>
            <h3>Talk to Echo</h3>
            <p className="text-muted">Chat with your AI companion about your creations.</p>
            <button onClick={() => navigate('/echo')} className="btn-secondary">Open Comlink</button>
          </motion.div>
        </section>

        {/* Quests */}
        <section className="quests-section">
          <h3 className="section-title"><Star size={20} className="text-warning" /> Active Quests</h3>
          <div className="quests-grid">
            {activeQuests.length === 0 ? (
              <div className="glass-panel empty-state text-muted">
                No active quests right now. Talk to Echo to get one!
              </div>
            ) : (
              activeQuests.map((q, idx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  key={idx} 
                  className="glass-panel quest-card"
                >
                  <div className="quest-header">
                    <h4>{q.quests.title}</h4>
                    <span className="xp-badge">+{q.quests.xp_reward} XP</span>
                  </div>
                  <p className="text-muted text-sm">{q.quests.description}</p>
                </motion.div>
              ))
            )}
          </div>
        </section>

        {/* Gallery */}
        <section className="gallery-section">
          <h3 className="section-title">Your Universe</h3>
          <div className="gallery-grid">
            {buildHistory.length === 0 ? (
              <div className="glass-panel empty-state text-muted">
                You haven't scanned any builds yet.
              </div>
            ) : (
              buildHistory.map((build) => (
                <div key={build.id} className="glass-panel gallery-item">
                  <div className="img-wrapper">
                    <img src={build.image_url.replace('http://localhost:8000', 'http://127.0.0.1:8000')} alt={build.subject} />
                  </div>
                  <div className="item-details">
                    <h4>{build.subject || 'Creation'}</h4>
                    <p className="text-sm text-muted line-clamp-2">{build.echo_reaction}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
