import React, { useEffect, useState } from 'react';
import { apiRequest, formatCurrency } from '../../services/api';
import type { Order, OrderStatus, PaymentStatus, SalesMetrics } from '../../types';
import {
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_LABELS,
} from '../../utils/labels';
import { IconPrinter } from '../../components/Icons';

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [metrics, setMetrics] = useState<SalesMetrics | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (orderStatusFilter !== 'all') {
        params.set('orderStatus', orderStatusFilter);
      }
      if (paymentStatusFilter !== 'all') {
        params.set('paymentStatus', paymentStatusFilter);
      }
      if (search.trim()) {
        params.set('search', search.trim());
      }

      const [ordersData, metricsData] = await Promise.all([
        apiRequest<Order[]>(`/admin/orders?${params.toString()}`, {}, true),
        apiRequest<SalesMetrics>('/admin/metrics', {}, true),
      ]);
      setOrders(ordersData);
      setMetrics(metricsData);

      if (selectedOrder) {
        const refreshed = ordersData.find((o) => o.id === selectedOrder.id);
        setSelectedOrder(refreshed ?? null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar los pedidos.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orderStatusFilter, paymentStatusFilter]);

  const handleOrderStatusChange = async (
    orderId: number,
    orderStatus: OrderStatus
  ) => {
    try {
      const updated = await apiRequest<Order>(
        `/admin/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ orderStatus }),
        },
        true
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar estado.');
    }
  };

  const handlePaymentStatusChange = async (
    orderId: number,
    paymentStatus: PaymentStatus
  ) => {
    try {
      const updated = await apiRequest<Order>(
        `/admin/orders/${orderId}/payment`,
        {
          method: 'PATCH',
          body: JSON.stringify({ paymentStatus }),
        },
        true
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(updated);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar pago.');
    }
  };

  return (
    <div>
      <div className="page-header no-print">
        <h1 className="page-title">Pedidos y Ventas</h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
          Actualizar
        </button>
      </div>

      {metrics && (
        <div className="kpi-grid no-print">
          <div className="card kpi-card">
            <div className="kpi-label">Ventas de hoy</div>
            <div className="kpi-value tabular">
              {formatCurrency(metrics.todaySales)}
            </div>
          </div>
          <div className="card kpi-card">
            <div className="kpi-label">Ventas del mes</div>
            <div className="kpi-value tabular">
              {formatCurrency(metrics.monthSales)}
            </div>
          </div>
          <div className="card kpi-card">
            <div className="kpi-label">Cobrado (señas + totales)</div>
            <div className="kpi-value tabular">
              {formatCurrency(metrics.totalCollected)}
            </div>
          </div>
          <div className="card kpi-card">
            <div className="kpi-label">Saldo por cobrar</div>
            <div className="kpi-value tabular">
              {formatCurrency(metrics.pendingBalance)}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card no-print" style={{ marginBottom: 18 }}>
        <div
          className="card-body"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'end',
          }}
        >
          <div className="field" style={{ flex: '1 1 220px' }}>
            <label htmlFor="searchOrders">Buscar por código, nombre o teléfono</label>
            <input
              id="searchOrders"
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData();
              }}
              placeholder="Ej: SM-123 o María"
            />
          </div>

          <div className="field" style={{ width: 180 }}>
            <label htmlFor="orderStatusFilter">Estado del pedido</label>
            <select
              id="orderStatusFilter"
              className="select"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
            >
              <option value="all">Todos</option>
              <option value="pending">Pendiente</option>
              <option value="preparing">En preparación</option>
              <option value="ready">Listo</option>
              <option value="delivered">Entregado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>

          <div className="field" style={{ width: 180 }}>
            <label htmlFor="paymentStatusFilter">Estado del pago</label>
            <select
              id="paymentStatusFilter"
              className="select"
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value)}
            >
              <option value="all">Todos</option>
              <option value="pending">Sin pagar</option>
              <option value="deposit_paid">Seña pagada</option>
              <option value="paid">Pago total</option>
              <option value="rejected">Pago rechazado</option>
            </select>
          </div>

          <button type="button" className="btn btn-primary" onClick={loadData}>
            Buscar
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error no-print" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {selectedOrder && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-body">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 12,
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.125rem' }}>
                Comanda {selectedOrder.orderCode} — {selectedOrder.customerName}
              </h2>
              <div className="no-print" style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => window.print()}
                >
                  <IconPrinter /> Imprimir comanda
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedOrder(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 12,
                fontSize: '0.875rem',
                marginBottom: 14,
              }}
            >
              <div>
                <strong>Teléfono:</strong> {selectedOrder.customerPhone}
              </div>
              <div>
                <strong>Entrega:</strong>{' '}
                {selectedOrder.deliveryType === 'pickup'
                  ? 'Retiro en local'
                  : `Envío: ${selectedOrder.deliveryAddress}`}
              </div>
              <div>
                <strong>Fecha/Hora:</strong> {selectedOrder.scheduledFor}
              </div>
              <div>
                <strong>Presentación:</strong> {selectedOrder.sizeNameSnapshot}{' '}
                ({selectedOrder.totalBoards} planchas /{' '}
                {selectedOrder.totalUnits} u.)
                {selectedOrder.basePreference &&
                  ` · ${
                    selectedOrder.basePreference === 'jamon'
                      ? 'Base de Jamón'
                      : 'Base de Queso'
                  }`}
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                <strong>Notas:</strong> {selectedOrder.notes}
              </div>
            )}

            <div className="table-wrap" style={{ marginBottom: 14 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Sabor</th>
                    <th>Planchas</th>
                    <th>Unidades</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.flavorNameSnapshot}</td>
                      <td className="tabular">{item.boardsCount}</td>
                      <td className="tabular">{item.unitsCount}</td>
                      <td className="tabular">
                        {formatCurrency(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div className="tabular" style={{ fontSize: '0.9375rem' }}>
                Total: <strong>{formatCurrency(selectedOrder.totalAmount)}</strong>{' '}
                · Abonado:{' '}
                <strong>{formatCurrency(selectedOrder.paidAmount)}</strong> ·
                Saldo:{' '}
                <strong>
                  {formatCurrency(
                    Math.max(
                      0,
                      Number(selectedOrder.totalAmount) -
                        Number(selectedOrder.paidAmount)
                    )
                  )}
                </strong>
              </div>

              <div className="no-print" style={{ display: 'flex', gap: 10 }}>
                <select
                  className="select"
                  value={selectedOrder.orderStatus}
                  onChange={(e) =>
                    handleOrderStatusChange(
                      selectedOrder.id,
                      e.target.value as OrderStatus
                    )
                  }
                >
                  <option value="pending">Pendiente</option>
                  <option value="preparing">En preparación</option>
                  <option value="ready">Listo</option>
                  <option value="delivered">Entregado</option>
                  <option value="cancelled">Cancelado</option>
                </select>

                <select
                  className="select"
                  value={selectedOrder.paymentStatus}
                  onChange={(e) =>
                    handlePaymentStatusChange(
                      selectedOrder.id,
                      e.target.value as PaymentStatus
                    )
                  }
                >
                  <option value="pending">Sin pagar</option>
                  <option value="deposit_paid">Seña pagada</option>
                  <option value="paid">Pago total</option>
                  <option value="rejected">Pago rechazado</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="card no-print">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Presentación</th>
                <th>Retiro / Envío</th>
                <th>Total</th>
                <th>Pago</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8}>Cargando pedidos...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8}>No hay pedidos que coincidan con el filtro.</td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {order.orderCode}
                    </td>
                    <td>
                      <div>{order.customerName}</div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {order.customerPhone}
                      </div>
                    </td>
                    <td>
                      <div>{order.sizeNameSnapshot}</div>
                      <div
                        className="tabular"
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {order.totalBoards} planchas ({order.totalUnits} u.)
                      </div>
                    </td>
                    <td>{order.scheduledFor}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          PAYMENT_STATUS_BADGE[order.paymentStatus]
                        }`}
                      >
                        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          ORDER_STATUS_BADGE[order.orderStatus]
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.orderStatus]}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        Ver detalle
                      </button>
                    </td>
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
