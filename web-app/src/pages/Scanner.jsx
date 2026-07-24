import { useRef, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, X, RefreshCw, Check, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import './Scanner.css';

export default function Scanner() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);

  // Initialize Camera
  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      // Fallback or handle permissions error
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
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(dataUrl);
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setResult(null);
  };

  const submitScan = async () => {
    if (!capturedImage) return;
    setIsProcessing(true);
    
    try {
      // Convert DataURL to Blob
      const res = await fetch(capturedImage);
      const blob = await res.blob();
      
      const response = await api.uploadScan(blob, user.id, 'creative');
      setResult(response);
    } catch (err) {
      console.error(err);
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
    <div className="scanner-page">
      <header className="scanner-header glass-panel">
        <button onClick={closeScanner} className="btn-icon">
          <X size={24} />
        </button>
        <h3>Spatial Sync</h3>
        <div style={{ width: 48 }} /> {/* Spacer */}
      </header>

      <main className="scanner-viewport">
        {!capturedImage ? (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="camera-feed"
            />
            {/* Viewfinder Overlay */}
            <div className="viewfinder">
              <div className="corner top-left" />
              <div className="corner top-right" />
              <div className="corner bottom-left" />
              <div className="corner bottom-right" />
            </div>
            
            <div className="scanner-controls">
              <button onClick={capturePhoto} className="btn-capture">
                <div className="capture-inner" />
              </button>
            </div>
          </>
        ) : (
          <div className="preview-container">
            <img src={capturedImage} alt="Captured" className="captured-preview" />
            
            <AnimatePresence>
              {isProcessing && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="processing-overlay glass-panel"
                >
                  <Loader2 className="spinner" size={48} />
                  <h3>Analyzing Structure...</h3>
                  <p className="text-muted">Echo is reviewing your build</p>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {result && (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }} 
                  animate={{ y: 0, opacity: 1 }}
                  className="result-overlay glass-panel"
                >
                  <div className="result-header">
                    <Check size={32} className="text-success" />
                    <h2>Scan Complete!</h2>
                    <span className="xp-badge">+{result.xp_earned} XP</span>
                  </div>
                  
                  <div className="result-body">
                    <p className="echo-reaction">"{result.echo_reaction}"</p>
                    
                    <div className="traits-grid">
                      <div className="trait-box">
                        <span className="text-muted text-sm">Stability</span>
                        <strong>{Math.round(result.traits.stability_score * 100)}%</strong>
                      </div>
                      <div className="trait-box">
                        <span className="text-muted text-sm">Complexity</span>
                        <strong>{Math.round(result.traits.complexity_score * 100)}%</strong>
                      </div>
                    </div>
                  </div>
                  
                  <button onClick={closeScanner} className="btn-primary w-full mt-4">
                    Return to Dashboard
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
                  <Check size={20} /> Confirm Scan
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Hidden Canvas for capturing frames */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </main>
    </div>
  );
}
