import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import type { CatalogResponse, StoreSettings } from '../../types';

export const AdminSettingsPage: React.FC = () => {
  const [form, setForm] = useState<StoreSettings>({
    storeName: 'Sándwiches de Miga',
    whatsappNumber: '',
    depositPercent: 50,
    allowDeposit: true,
    allowFullPayment: true,
    pickupAddress: '',
    openingHours: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<CatalogResponse>('/admin/catalog', {}, true)
      .then((data) => {
        if (data.settings) {
          setForm({
            ...data.settings,
            depositPercent: Number(data.settings.depositPercent),
          });
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiRequest(
        '/admin/settings',
        {
          method: 'PUT',
          body: JSON.stringify(form),
        },
        true
      );
      setMessage('Configuración guardada correctamente.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar la configuración.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Cargando configuración...</p>;

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title">Configuración del Local</h1>
      </div>

      <div className="card">
        <div className="card-body">
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="field">
              <label htmlFor="storeName">Nombre del local</label>
              <input
                id="storeName"
                className="input"
                required
                value={form.storeName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, storeName: e.target.value }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="whatsappNumber">
                Número de WhatsApp (para que el cliente envíe su resumen)
              </label>
              <input
                id="whatsappNumber"
                className="input"
                value={form.whatsappNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                }
                placeholder="Ej: 5491155551234"
              />
            </div>

            <div className="field">
              <label htmlFor="pickupAddress">
                Dirección para retirar pedidos (se muestra al cliente cuando elige
                &ldquo;Retirar en domicilio&rdquo;)
              </label>
              <input
                id="pickupAddress"
                className="input"
                value={form.pickupAddress}
                onChange={(e) =>
                  setForm((f) => ({ ...f, pickupAddress: e.target.value }))
                }
                placeholder="Ej: Av. Rivadavia 1234"
              />
            </div>

            <div className="field">
              <label htmlFor="openingHours">Horarios de atención</label>
              <input
                id="openingHours"
                className="input"
                value={form.openingHours}
                onChange={(e) =>
                  setForm((f) => ({ ...f, openingHours: e.target.value }))
                }
                placeholder="Ej: Martes a Domingos de 9:00 a 20:00"
              />
            </div>

            <div className="field">
              <label htmlFor="depositPercent">Porcentaje de seña (%)</label>
              <input
                id="depositPercent"
                type="number"
                min="1"
                max="100"
                className="input"
                required
                value={form.depositPercent}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    depositPercent: Number(e.target.value),
                  }))
                }
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={form.allowDeposit}
                onChange={(e) =>
                  setForm((f) => ({ ...f, allowDeposit: e.target.checked }))
                }
              />
              Permitir pago con seña en Mercado Pago
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={form.allowFullPayment}
                onChange={(e) =>
                  setForm((f) => ({ ...f, allowFullPayment: e.target.checked }))
                }
              />
              Permitir pago total en Mercado Pago
            </label>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  setMessage('');
                  setError('');
                  try {
                    const res = await apiRequest<{ sentTo: number }>(
                      '/admin/push/test',
                      { method: 'POST' },
                      true
                    );
                    if (res.sentTo === 0) {
                      setError(
                        'Primero activá los avisos desde el botón "Activar avisos" en el menú lateral.'
                      );
                    } else {
                      setMessage('Aviso de prueba enviado a tus dispositivos.');
                    }
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : 'No se pudo enviar el aviso de prueba.'
                    );
                  }
                }}
              >
                Probar notificación
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
