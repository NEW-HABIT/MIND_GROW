import { useRef, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, X, RefreshCw, Check, Loader2, Upload, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import AnimatedButterflies from '../components/AnimatedButterflies';
import './Scanner.css';

export default function Scanner() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);

  // Initialize Camera
  const startCamera = useCallback(async () => {
    try {
      setCameraError(false);
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn("Camera error or permission denied:", err);
      setCameraError(true);
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCapturedImage(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setResult(null);
  };

  const submitScan = async () => {
    if (!capturedImage) return;
    setIsProcessing(true);
    
    try {
      const res = await fetch(capturedImage);
      const blob = await res.blob();
      
      const response = await api.uploadScan(blob, user?.id || 'demo-child', 'creative');
      setResult(response);
    } catch (err) {
      console.error("Scan error:", err);
      alert('Failed to scan image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const closeScanner = () => {
    if (stream) stream.getTracks().forEach(track => track.stop());
    navigate('/dashboard');
  };

  return (
    <div className="scanner-page" style={{ position: 'relative', minHeight: '100vh', background: '#0b0f19' }}>
      <AnimatedButterflies />

      <header className="scanner-header glass-panel" style={{ zIndex: 10 }}>
        <button onClick={closeScanner} className="btn-icon" title="Close Scanner">
          <X size={24} />
        </button>
        <h3 className="text-gradient" style={{ fontSize: '1.4rem' }}>Spatial Sync Scanner 🦋</h3>
        <div style={{ width: 48 }} />
      </header>

      <main className="scanner-viewport" style={{ zIndex: 10 }}>
        {!capturedImage ? (
          <>
            {!cameraError ? (
              <>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="camera-feed"
                />
                <div className="viewfinder">
                  <div className="corner top-left" />
                  <div className="corner top-right" />
                  <div className="corner bottom-left" />
                  <div className="corner bottom-right" />
                </div>

                <div className="scanner-controls" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <button onClick={capturePhoto} className="btn-capture" title="Snap Photo">
                    <div className="capture-inner" />
                  </button>
                  <button 
                    onClick={() => fileInputRef.current?.click()} 
                    className="btn-secondary"
                    style={{ borderRadius: '9999px', padding: '12px 20px', display: 'flex', gap: '8px', alignItems: 'center' }}
                  >
                    <Upload size={18} /> Upload File
                  </button>
                </div>
              </>
            ) : (
              <div className="glass-panel flex-center" style={{ flexDirection: 'column', padding: '40px', textAlign: 'center', margin: '40px auto', maxWidth: '480px' }}>
                <Camera size={56} className="text-gradient" style={{ marginBottom: '16px' }} />
                <h2>Camera Unavailable</h2>
                <p className="text-muted" style={{ margin: '12px 0 24px' }}>
                  No active webcam detected or permission was denied. You can upload a photo of your build directly!
                </p>
                <button 
                  onClick={() => fileInputRef.current?.click()} 
                  className="btn-primary"
                  style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                >
                  <Upload size={20} /> Choose Photo File
                </button>
              </div>
            )}

            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              onChange={handleFileUpload} 
              style={{ display: 'none' }} 
            />
          </>
        ) : (
          <div className="preview-container">
            <img src={capturedImage} alt="Captured Build" className="captured-preview" />
            
            <AnimatePresence>
              {isProcessing && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="processing-overlay glass-panel"
                >
                  <Loader2 className="spinner" size={48} />
                  <h3>Analyzing Your Creation... 🦋</h3>
                  <p className="text-muted">Echo and Fluttery are building your XP traits!</p>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {result && (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }} 
                  animate={{ y: 0, opacity: 1 }}
                  className="result-overlay glass-panel"
                  style={{ border: '2px solid rgba(236, 72, 153, 0.4)' }}
                >
                  <div className="result-header">
                    <Check size={32} className="text-success" />
                    <h2>Scan Complete! 🎉</h2>
                    <span className="xp-badge"><Sparkles size={16} /> +{result.xp_earned} XP</span>
                  </div>
                  
                  <div className="result-body">
                    <p className="echo-reaction" style={{ fontSize: '1.1rem', fontStyle: 'italic', margin: '16px 0' }}>
                      "{result.echo_reaction}"
                    </p>
                    
                    <div className="traits-grid">
                      <div className="trait-box">
                        <span className="text-muted text-sm">Stability</span>
                        <strong>{Math.round((result.traits?.stability_score || 0.85) * 100)}%</strong>
                      </div>
                      <div className="trait-box">
                        <span className="text-muted text-sm">Complexity</span>
                        <strong>{Math.round((result.traits?.complexity_score || 0.90) * 100)}%</strong>
                      </div>
                    </div>
                  </div>
                  
                  <button onClick={closeScanner} className="btn-primary w-full mt-4" style={{ width: '100%', marginTop: '16px' }}>
                    Return to Universe 🚀
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {!isProcessing && !result && (
              <div className="preview-controls">
                <button onClick={retakePhoto} className="btn-secondary">
                  <RefreshCw size={20} /> Retake
                </button>
                <button onClick={submitScan} className="btn-primary">
                  <Check size={20} /> Confirm & Analyze
                </button>
              </div>
            )}
          </div>
        )}
        
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </main>
    </div>
  );
}
