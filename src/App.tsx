import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StorefrontPage } from './pages/StorefrontPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './components/AdminLayout';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminProductionPage } from './pages/admin/AdminProductionPage';
import { AdminCatalogPage } from './pages/admin/AdminCatalogPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { admin, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p>Verificando sesión...</p>
      </div>
    );
  }
  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<StorefrontPage />} />
          <Route
            path="/pedido-confirmado"
            element={<OrderConfirmationPage />}
          />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<Navigate to="pedidos" replace />} />
            <Route path="pedidos" element={<AdminOrdersPage />} />
            <Route path="produccion" element={<AdminProductionPage />} />
            <Route path="catalogo" element={<AdminCatalogPage />} />
            <Route path="configuracion" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
