import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import StockPage from './pages/StockPage';
import OrderStatement from './pages/OrderStatement';
import ActivityLog from './pages/ActivityLog';
import Analytics from './pages/Analytics';
import UserManagement from './pages/UserManagement';
import Layout from './components/Layout';
import Settings from './pages/Settings';
function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? <Layout>{children}</Layout> : <Navigate to="/login" />;
}

function App() {
  const { currentUser } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={currentUser ? <Navigate to="/stock" /> : <Login />} />
        <Route path="/signup" element={currentUser ? <Navigate to="/stock" /> : <Signup />} />
        <Route path="/stock" element={<ProtectedRoute><StockPage /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><OrderStatement /></ProtectedRoute>} />
        <Route path="/log" element={<ProtectedRoute><ActivityLog /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to={currentUser ? "/stock" : "/login"} />} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;