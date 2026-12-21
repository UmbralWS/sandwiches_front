import type { OrderStatus, PaymentStatus } from '../types';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  preparing: 'En preparación',
  ready: 'Listo',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  pending: 'badge-warning',
  preparing: 'badge-info',
  ready: 'badge-success',
  delivered: 'badge-neutral',
  cancelled: 'badge-danger',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Sin pagar',
  deposit_paid: 'Seña pagada',
  paid: 'Pago total',
  rejected: 'Pago rechazado',
};

export const PAYMENT_STATUS_BADGE: Record<PaymentStatus, string> = {
  pending: 'badge-warning',
  deposit_paid: 'badge-info',
  paid: 'badge-success',
  rejected: 'badge-danger',
};
