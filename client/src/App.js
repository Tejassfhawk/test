import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientForm from './pages/ClientForm';
import ClientDetail from './pages/ClientDetail';
import Devices from './pages/Devices';
import Notifications from './pages/Notifications';
import Admin from './pages/Admin';
import Profile from './pages/Profile';
import LoadingSpinner from './components/LoadingSpinner';

const PrivateRoute = ({ children, requireAdmin = false }) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      
      <Route path="/" element={
        <PrivateRoute>
          <Layout />
        </PrivateRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/new" element={
          <PrivateRoute requireAdmin>
            <ClientForm />
          </PrivateRoute>
        } />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route path="clients/:id/edit" element={
          <PrivateRoute requireAdmin>
            <ClientForm />
          </PrivateRoute>
        } />
        <Route path="devices" element={
          <PrivateRoute requireAdmin>
            <Devices />
          </PrivateRoute>
        } />
        <Route path="notifications" element={<Notifications />} />
        <Route path="admin" element={
          <PrivateRoute requireAdmin>
            <Admin />
          </PrivateRoute>
        } />
        <Route path="profile" element={<Profile />} />
      </Route>
    </Routes>
  );
}

export default App;