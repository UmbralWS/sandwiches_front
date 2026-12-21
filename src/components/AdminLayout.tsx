import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconBell,
  IconChevronLeft,
  IconChevronRight,
  IconClipboard,
  IconKitchen,
  IconLayers,
  IconLogOut,
  IconMenu,
  IconSettings,
  IconStore,
} from './Icons';
import {
  disableAdminPushNotifications,
  enableAdminPushNotifications,
  getCurrentPushSubscription,
  isPushSupported,
} from '../utils/pushNotifications';

export const AdminLayout: React.FC = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pushActive, setPushActive] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState('');

  useEffect(() => {
    getCurrentPushSubscription()
      .then((sub) => setPushActive(Boolean(sub)))
      .catch(() => setPushActive(false));
  }, []);

  const handleTogglePush = async () => {
    setPushBusy(true);
    setPushError('');
    try {
      if (pushActive) {
        await disableAdminPushNotifications();
        setPushActive(false);
      } else {
        await enableAdminPushNotifications();
        setPushActive(true);
      }
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : 'No se pudieron configurar los avisos.'
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin/pedidos', label: 'Pedidos', icon: <IconClipboard /> },
    { to: '/admin/produccion', label: 'Producción', icon: <IconKitchen /> },
    { to: '/admin/catalogo', label: 'Catálogo', icon: <IconLayers /> },
    { to: '/admin/configuracion', label: 'Configuración', icon: <IconSettings /> },
  ];

  return (
    <div className="admin-shell">
      <aside
        className={`admin-sidebar no-print ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="admin-sidebar-top">
          <div className="admin-brand-row">
            {!collapsed && (
              <span className="admin-brand-name">Gestión del Local</span>
            )}
            <button
              type="button"
              className="sidebar-toggle-btn desktop-only"
              aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
              onClick={() => setCollapsed((prev) => !prev)}
            >
              {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
            </button>
          </div>

          <nav className="admin-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? 'active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                {item.icon}
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}

            <NavLink
              to="/"
              onClick={() => setMobileOpen(false)}
              className="admin-nav-link"
              title={collapsed ? 'Ver catálogo' : undefined}
            >
              <IconStore />
              {!collapsed && <span>Ver catálogo</span>}
            </NavLink>
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          {isPushSupported() && (
            <button
              type="button"
              className="admin-nav-link"
              style={{
                background: pushActive ? 'var(--success-bg)' : 'transparent',
                color: pushActive ? 'var(--success-text)' : 'var(--text-secondary)',
                border: 'none',
                width: '100%',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              disabled={pushBusy}
              onClick={handleTogglePush}
              title={
                collapsed
                  ? pushActive
                    ? 'Avisos activos'
                    : 'Activar avisos'
                  : undefined
              }
            >
              <IconBell />
              {!collapsed && (
                <span>
                  {pushBusy
                    ? 'Actualizando...'
                    : pushActive
                      ? 'Avisos activos'
                      : 'Activar avisos'}
                </span>
              )}
            </button>
          )}
          {!collapsed && pushError && (
            <div style={{ fontSize: '0.75rem', color: 'var(--danger-text)', padding: '0 6px' }}>
              {pushError}
            </div>
          )}
          {!collapsed && admin && (
            <div style={{ padding: '0 6px' }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                {admin.name}
              </div>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {admin.email}
              </div>
            </div>
          )}
          <button
            type="button"
            className="admin-nav-link"
            style={{
              background: 'transparent',
              border: 'none',
              width: '100%',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={handleLogout}
            title={collapsed ? 'Cerrar sesión' : undefined}
          >
            <IconLogOut />
            {!collapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>

      <div className="admin-content-wrap">
        <div className="admin-mobile-bar no-print">
          <span style={{ fontWeight: 700 }}>Gestión del Local</span>
          <button
            type="button"
            className="sidebar-toggle-btn"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <IconMenu />
          </button>
        </div>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
