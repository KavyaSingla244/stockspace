import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// One chunk per page, so visitors download only the page they open (the
// charts library, for example, loads only with the pages that use it).
const LandingPage    = lazy(() => import('./pages/LandingPage'));
const Signup         = lazy(() => import('./pages/Signup'));
const Dashboard      = lazy(() => import('./pages/Dashboard'));
const StockPage      = lazy(() => import('./pages/StockPage'));
const OrderStatement = lazy(() => import('./pages/OrderStatement'));
const ActivityLog    = lazy(() => import('./pages/ActivityLog'));
const Analytics      = lazy(() => import('./pages/Analytics'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const Settings       = lazy(() => import('./pages/Settings'));
const PrivacyPolicy  = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));

function PageFallback() {
  return <div aria-busy="true" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>;
}

function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? <Layout>{children}</Layout> : <Navigate to="/" />;
}

function App() {
  const { currentUser } = useAuth();

  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public */}
        <Route path="/"       element={currentUser ? <Navigate to="/dashboard" /> : <LandingPage />} />
        <Route path="/login"  element={currentUser ? <Navigate to="/dashboard" /> : <LandingPage />} />
        <Route path="/signup" element={currentUser ? <Navigate to="/dashboard" /> : <Signup />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/tos"     element={<TermsOfService />} />

        {/* Protected — dashboard is now default */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/stock"     element={<ProtectedRoute><StockPage /></ProtectedRoute>} />
        <Route path="/orders"    element={<ProtectedRoute><OrderStatement /></ProtectedRoute>} />
        <Route path="/log"       element={<ProtectedRoute><ActivityLog /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
        <Route path="/users"     element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
        <Route path="/settings"  element={<ProtectedRoute><Settings /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to={currentUser ? "/dashboard" : "/"} />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;