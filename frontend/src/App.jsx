import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { RideProvider } from './context/RideContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import RoleSelect from './pages/RoleSelect';
import Login from './pages/Login';
import Register from './pages/Register';
import RiderDashboard from './pages/rider/RiderDashboard';
import RideStatus from './pages/rider/RideStatus';
import FeedbackPage from './pages/rider/FeedbackPage';
import DriverDashboard from './pages/driver/DriverDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <RideProvider>
            <Routes>
              {/* Public */}
              <Route path="/" element={<RoleSelect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Rider */}
              <Route
                path="/rider"
                element={
                  <ProtectedRoute roles={['rider']}>
                    <RiderDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rider/ride/:rideId"
                element={
                  <ProtectedRoute roles={['rider']}>
                    <RideStatus />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rider/feedback/:rideId"
                element={
                  <ProtectedRoute roles={['rider']}>
                    <FeedbackPage />
                  </ProtectedRoute>
                }
              />

              {/* Driver */}
              <Route
                path="/driver"
                element={
                  <ProtectedRoute roles={['driver']}>
                    <DriverDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Admin */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </RideProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
