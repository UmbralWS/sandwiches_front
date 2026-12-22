import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest, formatCurrency } from '../services/api';
import type { CatalogResponse, Order } from '../types';
import {
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_LABELS,
} from '../utils/labels';

export const OrderConfirmationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') ?? '';
  const mpStatus = searchParams.get('status');
  const mpPaymentId =
    searchParams.get('payment_id') || searchParams.get('collection_id') || '';

  const [order, setOrder] = useState<Order | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) {
      setError('No se indicó el código del pedido.');
      setLoading(false);
      return;
    }

    const query = mpPaymentId
      ? `?payment_id=${encodeURIComponent(mpPaymentId)}`
      : '';

    Promise.all([
      apiRequest<Order>(
        `/orders/by-code/${encodeURIComponent(code)}${query}`
      ),
      apiRequest<CatalogResponse>('/catalog').catch(() => null),
    ])
      .then(([orderData, catalogData]) => {
        setOrder(orderData);
        if (catalogData?.settings?.whatsappNumber) {
          setWhatsappNumber(catalogData.settings.whatsappNumber);
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [code, mpPaymentId]);

  const buildWhatsappUrl = () => {
    if (!order || !whatsappNumber) return '#';
    const cleanPhone = whatsappNumber.replace(/\D/g, '');
    const itemsText = order.items
      .map((i) => `- ${i.boardsCount} plancha(s) de ${i.flavorNameSnapshot} (${i.unitsCount} u.)`)
      .join('\n');
    const text = `Hola! Realicé el pedido *${order.orderCode}*:\n${order.sizeNameSnapshot}\n${itemsText}\nTotal: ${formatCurrency(order.totalAmount)}\nPara: ${order.scheduledFor}`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="store-main" style={{ maxWidth: 680 }}>
      {loading ? (
        <p>Cargando detalle del pedido...</p>
      ) : error || !order ? (
        <div className="card">
          <div className="card-body">
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              {error || 'No se pudo cargar el pedido.'}
            </div>
            <Link to="/" className="btn btn-primary">
              Volver al catálogo
            </Link>
          </div>
        </div>
      ) : (
        <div className="card">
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
              <h1 style={{ margin: 0, fontSize: '1.375rem' }}>
                Pedido {order.orderCode}
              </h1>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className={`badge ${ORDER_STATUS_BADGE[order.orderStatus]}`}>
                  {ORDER_STATUS_LABELS[order.orderStatus]}
                </span>
                <span
                  className={`badge ${PAYMENT_STATUS_BADGE[order.paymentStatus]}`}
                >
                  {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                </span>
              </div>
            </div>

            {mpStatus === 'failure' && (
              <div className="alert alert-error" style={{ marginBottom: 14 }}>
                El pago no se completó. Podés reintentarlo desde el botón de
                abajo o comunicarte con el local.
              </div>
            )}

            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              A nombre de <strong>{order.customerName}</strong> ·{' '}
              {order.deliveryType === 'pickup'
                ? 'Retiro en local'
                : `Envío a ${order.deliveryAddress}`}{' '}
              ({order.scheduledFor})
            </p>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                borderBottom: '1px solid var(--border-subtle)',
                padding: '12px 0',
                margin: '14px 0',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontWeight: 600 }}>
                {order.sizeNameSnapshot} ({order.totalBoards} planchas /{' '}
                {order.totalUnits} unidades)
                {order.basePreference &&
                  ` · ${
                    order.basePreference === 'jamon'
                      ? 'Base de Jamón'
                      : 'Base de Queso'
                  }`}
              </div>
              {order.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.9375rem',
                  }}
                >
                  <span>
                    {item.boardsCount}x {item.flavorNameSnapshot} ({item.unitsCount}{' '}
                    u.)
                  </span>
                  <span className="tabular">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total del pedido</span>
                <strong className="tabular">
                  {formatCurrency(order.totalAmount)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>
                  Monto abonado ({order.paymentMode === 'deposit' ? 'Seña' : 'Total'})
                </span>
                <span className="tabular">
                  {formatCurrency(order.paidAmount)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {order.paymentStatus === 'pending' && order.mpInitPoint && (
                <a href={order.mpInitPoint} className="btn btn-primary">
                  Pagar con Mercado Pago ({formatCurrency(order.amountToPay)})
                </a>
              )}
              {whatsappNumber && (
                <a
                  href={buildWhatsappUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  Enviar resumen por WhatsApp
                </a>
              )}
              <Link to="/" className="btn btn-secondary">
                Hacer otro pedido
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
