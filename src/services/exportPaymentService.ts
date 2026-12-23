import { ExportScope } from '../types/cv';

export interface ExportConfigResponse {
  priceCents: number;
  currency: string;
  webhookConfigured: boolean;
  tokenSigningMode: 'configured' | 'ephemeral-dev';
  tokenTtlSeconds: number;
}

export interface ExportOrderResponse {
  orderId: string;
  status: 'pending' | 'paid' | 'expired';
  exportScope: ExportScope;
  amountCents: number;
  currency: string;
  paidAt: number | null;
  expiresAt: number;
  webhookConfigured?: boolean;
}

export interface ExportTokenResponse {
  token: string;
  expiresAt: number;
  exportScope: ExportScope;
  orderId: string;
}

export interface VerifyTokenResponse {
  valid: boolean;
  orderId?: string;
  exportScope?: ExportScope;
  expiresAt?: number;
  error?: string;
}

export function formatExportPrice(amountCents: number, currency: string): string {
  const value = (amountCents / 100).toFixed(2);
  if (currency === 'USD') return `$${value}`;
  if (currency === 'EUR') return `€${value}`;
  if (currency === 'BDT') return `৳${value}`;
  return `${currency} ${value}`;
}

export async function fetchExportConfig(): Promise<ExportConfigResponse> {
  const res = await fetch('/api/export/config', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Could not reach export verification service.');
  }
  return res.json();
}

export async function createExportOrder(params: {
  exportScope: ExportScope;
  cvTitle: string;
  customerEmail?: string;
}): Promise<ExportOrderResponse> {
  const res = await fetch('/api/export/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not create export order.');
  }
  return data;
}

export async function getExportOrderStatus(orderId: string): Promise<ExportOrderResponse> {
  const res = await fetch(`/api/export/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not verify order status.');
  }
  return data;
}

export async function requestSignedDownloadToken(orderId: string): Promise<ExportTokenResponse> {
  const res = await fetch('/api/export/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ orderId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Payment not verified yet.');
  }
  return data;
}

export async function verifyAndConsumeDownloadToken(token: string): Promise<VerifyTokenResponse> {
  const res = await fetch('/api/export/verify-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { valid: false, error: data.error || 'Download token rejected.' };
  }
  return data;
}
