import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Pages
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import ParentPortal from './pages/ParentPortal';
import Scanner from './pages/Scanner';
import EchoChat from './pages/EchoChat';

// Component to protect routes based on auth state
const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  
  if (isLoading) return <div className="flex-center page-wrapper">Loading universe...</div>;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (allowedRole && user?.role !== allowedRole) return <Navigate to="/dashboard" replace />;
  
  return children;
};

export default function App() {
  const { init, user, isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    init();
  }, [init]);

  if (isLoading) {
    return <div className="flex-center page-wrapper">Initializing MindGrow...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Route */}
        <Route 
          path="/" 
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Auth />} 
        />
        
        {/* Main Dashboard (Child or Parent generic landing) */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              {user?.role === 'parent' ? <Navigate to="/parent-portal" replace /> : <Dashboard />}
            </ProtectedRoute>
          } 
        />

        {/* Parent Portal */}
        <Route 
          path="/parent-portal" 
          element={
            <ProtectedRoute allowedRole="parent">
              <ParentPortal />
            </ProtectedRoute>
          } 
        />

        {/* Child specific interactive views */}
        <Route 
          path="/scan" 
          element={
            <ProtectedRoute allowedRole="child">
              <Scanner />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/echo" 
          element={
            <ProtectedRoute allowedRole="child">
              <EchoChat />
            </ProtectedRoute>
          } 
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
