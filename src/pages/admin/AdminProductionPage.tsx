import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import type { ProductionRow } from '../../types';
import { IconPrinter } from '../../components/Icons';

export const AdminProductionPage: React.FC = () => {
  const [rows, setRows] = useState<ProductionRow[]>([]);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [includePending, setIncludePending] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProduction = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        activeOrdersCount: number;
        rows: ProductionRow[];
      }>(
        `/admin/production-summary?includePending=${includePending}`,
        {},
        true
      );
      setRows(data.rows);
      setActiveOrdersCount(data.activeOrdersCount);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el resumen de producción.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduction();
  }, [includePending]);

  return (
    <div>
      <div className="page-header no-print">
        <h1 className="page-title">Resumen de Producción</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.875rem',
            }}
          >
            <input
              type="checkbox"
              checked={includePending}
              onChange={(e) => setIncludePending(e.target.checked)}
            />
            Incluir pedidos pendientes y listos
          </label>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            <IconPrinter /> Imprimir hoja
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
        Total de pedidos activos contemplados:{' '}
        <strong className="tabular">{activeOrdersCount}</strong>
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sabor / Variedad</th>
                <th>Tamaño</th>
                <th>Planchas a preparar</th>
                <th>Total unidades</th>
                <th>Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>Calculando producción...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5}>No hay planchas pendientes de preparación.</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.key}>
                    <td style={{ fontWeight: 600 }}>{row.flavorName}</td>
                    <td>{row.sizeName}</td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {row.totalBoards}
                    </td>
                    <td className="tabular">{row.totalUnits}</td>
                    <td className="tabular">{row.ordersCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
