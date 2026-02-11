import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { setAuthToken } from '@/utils/api';
import '@/App.css';

// Pages
import LandingPage from '@/pages/LandingPage';
import AuthPage from '@/pages/AuthPage';
import PassengerDashboard from '@/pages/PassengerDashboard';
import DriverDashboard from '@/pages/DriverDashboard';
import RideTracking from '@/pages/RideTracking';
import RatingPage from '@/pages/RatingPage';
import CommissionsPage from '@/pages/CommissionsPage';

// Protected Route Component
const ProtectedRoute = ({ children, requiredType }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-neutral-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (requiredType && user.user_type !== requiredType) {
    return <Navigate to={user.user_type === 'driver' ? '/driver' : '/passenger'} replace />;
  }

  return children;
};

// Auth Route Component (redirect if already logged in)
const AuthRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-neutral-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to={user.user_type === 'driver' ? '/driver' : '/passenger'} replace />;
  }

  return children;
};

// App Content with Routes
const AppContent = () => {
  const { token } = useAuth();

  // Set auth token for API calls
  React.useEffect(() => {
    if (token) {
      setAuthToken(token);
    }
  }, [token]);

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        
        {/* Auth Routes */}
        <Route
          path="/auth"
          element={
            <AuthRoute>
              <AuthPage />
            </AuthRoute>
          }
        />

        {/* Protected Passenger Routes */}
        <Route
          path="/passenger"
          element={
            <ProtectedRoute requiredType="passenger">
              <PassengerDashboard />
            </ProtectedRoute>
          }
        />

        {/* Protected Driver Routes */}
        <Route
          path="/driver"
          element={
            <ProtectedRoute requiredType="driver">
              <DriverDashboard />
            </ProtectedRoute>
          }
        />

        {/* Protected Shared Routes */}
        <Route
          path="/ride/:rideId"
          element={
            <ProtectedRoute>
              <RideTracking />
            </ProtectedRoute>
          }
        />

        <Route
          path="/rate/:rideId"
          element={
            <ProtectedRoute>
              <RatingPage />
            </ProtectedRoute>
          }
        />

        {/* Commissions Page (Admin/All users) */}
        <Route
          path="/commissions"
          element={
            <ProtectedRoute>
              <CommissionsPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Toast Notifications */}
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1A1A1A',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            padding: '16px',
          },
          className: 'sonner-toast',
          duration: 3000,
        }}
      />
    </>
  );
};

// Main App Component
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;