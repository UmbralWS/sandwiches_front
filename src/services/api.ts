const defaultHost =
  typeof window !== 'undefined' ? window.location.hostname : 'localhost';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : `http://${defaultHost}:4000/api`);

if (typeof window !== 'undefined') {
  console.info(
    `[Front] Origen: ${window.location.origin} | API: ${API_BASE}`
  );
}

const TOKEN_KEY = 'sandwiches_admin_token';

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (withAuth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && withAuth) {
      clearAdminToken();
    }
    const message =
      payload?.message || 'No se pudo completar la operación. Intentá nuevamente.';
    throw new Error(message);
  }

  return payload as T;
}

export async function uploadAdminImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);

  const token = getAdminToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}/admin/upload-image`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      payload?.message || 'No se pudo subir la imagen. Intentá nuevamente.'
    );
  }

  return payload.imageUrl as string;
}

export function formatCurrency(amount: number | string): string {
  const num = Number(amount);
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(Number.isNaN(num) ? 0 : num);
}
