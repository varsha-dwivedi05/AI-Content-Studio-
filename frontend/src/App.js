import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Studio from './pages/Studio';
import AIAssistant from './components/UI/AIAssistant';
import ThemeToggle from './components/UI/ThemeToggle';

// Page transition wrapper
const PageWrapper = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
};

function AppContent() {
  const location = useLocation();
  const [showAssistant, setShowAssistant] = useState(false);

  useEffect(() => {
    // Show assistant after 3 seconds on dashboard
    if (location.pathname === '/') {
      const timer = setTimeout(() => setShowAssistant(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [location]);

  return (
    <div className="min-h-screen bg-dark-500 relative">
      {/* AI Assistant - Always available on all pages */}
      <AIAssistant />
      
      {/* Theme Toggle */}
      <ThemeToggle />
      
      {/* Page Routes with Transitions */}
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={
            <PageWrapper>
              <Dashboard />
            </PageWrapper>
          } />
          <Route path="/login" element={
            <PageWrapper>
              <Login />
            </PageWrapper>
          } />
          <Route path="/studio" element={
            <PageWrapper>
              <Studio />
            </PageWrapper>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1e1e2e',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
            padding: '16px',
          },
          success: {
            icon: '🎉',
            style: {
              border: '1px solid rgba(34, 197, 94, 0.2)',
            },
          },
          error: {
            icon: '❌',
            style: {
              border: '1px solid rgba(239, 68, 68, 0.2)',
            },
          },
        }}
      />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;