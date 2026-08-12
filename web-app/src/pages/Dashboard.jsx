import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import { LogOut, Camera, MessageSquare, Star, Sparkles, Award } from 'lucide-react';
import AnimatedButterflies from '../components/AnimatedButterflies';
import SparkleTrail from '../components/SparkleTrail';
import MascotFluttery from '../components/MascotFluttery';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, signOut } = useAuthStore();
  const [activeQuests, setActiveQuests] = useState([]);
  const [buildHistory, setBuildHistory] = useState([]);

  useEffect(() => {
    if (user?.id) {
      api.getActiveQuests(user.id)
        .then((res) => setActiveQuests(Array.isArray(res) ? res : (res?.quests || [])))
        .catch((err) => {
          console.warn("getActiveQuests error, using demo quests:", err);
          setActiveQuests([
            {
              quests: {
                id: 'q1',
                title: 'Build a Floating Butterfly Island 🦋',
                description: 'Use bright colors and layered blocks to build a sky haven for butterflies!',
                xp_reward: 150
              }
            },
            {
              quests: {
                id: 'q2',
                title: 'Construct the Tallest Arch 🏰',
                description: 'Test your structural balance with a wide bridge arch!',
                xp_reward: 200
              }
            }
          ]);
        });

      api.getBuildHistory(user.id)
        .then((res) => setBuildHistory(Array.isArray(res) ? res : (res?.builds || [])))
        .catch((err) => {
          console.warn("getBuildHistory error:", err);
          setBuildHistory([]);
        });
    }
  }, [user]);

  return (
    <div className="page-wrapper dashboard-page" style={{ position: 'relative', background: '#0b0f19' }}>
      {/* Animated Butterflies & Magic Particles */}
      <AnimatedButterflies />
      <SparkleTrail />
      <MascotFluttery />

      {/* Top Navbar */}
      <header className="glass-panel navbar" style={{ zIndex: 10 }}>
        <div className="navbar-content container">
          <div className="user-info">
            <div className="avatar-circle" style={{ background: 'linear-gradient(135deg, #ec4899, #6366f1)', border: '2px solid #fff' }}>
              {user?.display_name?.charAt(0).toUpperCase() || 'B'}
            </div>
            <div>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {user?.display_name || 'Young Builder'} 🦋
              </h2>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '2px' }}>
                <span className="level-badge"><Award size={14} /> Level 5 Master Builder</span>
                <span className="xp-badge"><Sparkles size={14} /> 750 XP</span>
              </div>
            </div>
          </div>
          <button onClick={signOut} className="btn-icon" title="Log Out">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="container dashboard-main" style={{ zIndex: 10, position: 'relative' }}>
        {/* Quick Actions */}
        <section className="action-grid">
          <motion.div 
            whileHover={{ scale: 1.03, y: -4 }} 
            className="glass-panel action-card primary-action joyful-card"
            style={{ border: '2px solid rgba(236, 72, 153, 0.3)' }}
          >
            <div className="action-icon-wrapper camera-bg" style={{ background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)' }}>
              <Camera size={36} />
            </div>
            <h3 className="text-gradient">Scan a Build 📸</h3>
            <p className="text-muted">Bring your physical creations to life with AI vision!</p>
            <button onClick={() => navigate('/scan')} className="btn-primary" style={{ marginTop: '12px' }}>
              Launch Scanner 🦋
            </button>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.03, y: -4 }} 
            className="glass-panel action-card secondary-action joyful-card"
            style={{ border: '2px solid rgba(99, 102, 241, 0.3)' }}
          >
            <div className="action-icon-wrapper echo-bg" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)' }}>
              <MessageSquare size={36} />
            </div>
            <h3 style={{ color: '#60a5fa' }}>Talk to Echo 🎙️</h3>
            <p className="text-muted">Chat or voice query Echo & Fluttery about building ideas!</p>
            <button onClick={() => navigate('/echo')} className="btn-secondary" style={{ marginTop: '12px' }}>
              Open Comlink 💬
            </button>
          </motion.div>
        </section>

        {/* Active Quests */}
        <section className="quests-section" style={{ marginTop: '32px' }}>
          <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Star size={24} className="text-warning" /> Joyful Quests & Missions
          </h3>
          <div className="quests-grid">
            {activeQuests.length === 0 ? (
              <div className="glass-panel empty-state text-muted" style={{ padding: '32px', textAlign: 'center' }}>
                No active quests right now. Talk to Echo to discover your next challenge! 🦋
              </div>
            ) : (
              activeQuests.map((q, idx) => {
                const questData = q.quests || q;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={idx} 
                    className="glass-panel quest-card joyful-card"
                    style={{ padding: '20px' }}
                  >
                    <div className="quest-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h4 style={{ fontSize: '1.1rem', color: '#f3f4f6' }}>{questData.title || 'Creative Quest'}</h4>
                      <span className="xp-badge"><Sparkles size={14} /> +{questData.xp_reward || 100} XP</span>
                    </div>
                    <p className="text-muted text-sm">{questData.description || 'Build and scan your creation to unlock XP badges!'}</p>
                  </motion.div>
                );
              })
            )}
          </div>
        </section>

        {/* Gallery */}
        <section className="gallery-section" style={{ marginTop: '36px', marginBottom: '40px' }}>
          <h3 className="section-title">Your Creative Universe 🌌</h3>
          <div className="gallery-grid">
            {buildHistory.length === 0 ? (
              <div className="glass-panel empty-state text-muted" style={{ padding: '32px', textAlign: 'center' }}>
                You haven't scanned any builds yet. Tap "Launch Scanner" above to capture your first creation! 📸✨
              </div>
            ) : (
              buildHistory.map((build) => (
                <div key={build.id} className="glass-panel gallery-item joyful-card">
                  <div className="img-wrapper" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                    <img 
                      src={build.image_url ? build.image_url.replace('http://localhost:8000', 'http://127.0.0.1:8000') : ''} 
                      alt={build.subject || 'Creation'} 
                      style={{ width: '100%', height: '180px', objectFit: 'cover' }}
                    />
                  </div>
                  <div className="item-details" style={{ padding: '12px 4px 4px' }}>
                    <h4>{build.subject || 'Magical Creation'}</h4>
                    <p className="text-sm text-muted line-clamp-2">"{build.echo_reaction || 'Awesome build!'}"</p>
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
