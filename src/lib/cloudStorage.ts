import type {
  CloudProviderType,
  CloudStorageObject,
  CloudStorageProvider,
  RoutingStrategy,
} from '../types';

const ADMIN_TOKEN_KEY = 'snx_admin_bearer_v1';

export function getStoredAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token: string) {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function authHeaders(): Record<string, string> {
  const token = getStoredAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function adminLoginApi(
  username: string,
  password: string
): Promise<{ ok: boolean; username?: string; expiresAt?: number; error?: string }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid admin username or password.' };
    }
    if (data.token) setStoredAdminToken(data.token);
    return { ok: true, username: data.username, expiresAt: data.expiresAt };
  } catch {
    return {
      ok: false,
      error: 'Could not reach STREAMNEXA Admin Authentication Server (/api/admin/login).',
    };
  }
}

export async function getAdminSessionApi(): Promise<{
  authenticated: boolean;
  username?: string;
  expiresAt?: number;
}> {
  try {
    const res = await fetch('/api/admin/session', {
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
    if (!res.ok) return { authenticated: false };
    return await res.json();
  } catch {
    return { authenticated: false };
  }
}

export async function adminLogoutApi(): Promise<void> {
  setStoredAdminToken('');
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
  } catch {
    // Ignore network errors on logout
  }
}

export async function changeAdminCredentialsApi(input: {
  currentPassword: string;
  newUsername: string;
  newPassword: string;
}): Promise<{ ok: boolean; username?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/change-credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      credentials: 'same-origin',
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not update credentials.' };
    }
    if (data.token) setStoredAdminToken(data.token);
    return { ok: true, username: data.username };
  } catch {
    return { ok: false, error: 'Network error updating admin credentials.' };
  }
}

export interface StorageSummaryResponse {
  ok: boolean;
  routingStrategy: RoutingStrategy;
  autoMirrorMetadata: boolean;
  maxSingleUploadMb: number;
  totalQuotaBytes: number;
  totalUsedBytes: number;
  providers: CloudStorageProvider[];
  objects: CloudStorageObject[];
}

export async function fetchStorageSummaryApi(asAdmin = false): Promise<StorageSummaryResponse | null> {
  try {
    const endpoint = asAdmin ? '/api/storage/admin' : '/api/storage/summary';
    const res = await fetch(endpoint, {
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateStorageRoutingApi(
  routingStrategy: RoutingStrategy,
  autoMirrorMetadata: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/storage/routing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      credentials: 'same-origin',
      body: JSON.stringify({ routingStrategy, autoMirrorMetadata }),
    });
    const data = await res.json();
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error updating routing policy.' };
  }
}

export async function addCloudProviderApi(input: {
  name: string;
  type: CloudProviderType;
  region: string;
  bucketName: string;
  publicBaseUrl: string;
  quotaGb: number;
  zeroEgress: boolean;
  isPrimary: boolean;
  accessKeyId?: string;
  secretAccessKey?: string;
  notes?: string;
}): Promise<{ ok: boolean; provider?: CloudStorageProvider; error?: string }> {
  try {
    const res = await fetch('/api/storage/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      credentials: 'same-origin',
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Failed to add cloud bucket.' };
    return { ok: true, provider: data.provider };
  } catch {
    return { ok: false, error: 'Network error adding cloud bucket.' };
  }
}

export async function patchCloudProviderApi(
  id: string,
  patch: Partial<{
    enabled: boolean;
    isPrimary: boolean;
    zeroEgress: boolean;
    quotaGb: number;
    publicBaseUrl: string;
    bucketName: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
  }>
): Promise<{ ok: boolean; provider?: CloudStorageProvider; error?: string }> {
  try {
    const res = await fetch(`/api/storage/providers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      credentials: 'same-origin',
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Update failed.' };
    return { ok: true, provider: data.provider };
  } catch {
    return { ok: false, error: 'Network error updating provider.' };
  }
}

export async function testCloudProviderApi(
  id: string
): Promise<{ ok: boolean; provider?: CloudStorageProvider; error?: string }> {
  try {
    const res = await fetch(`/api/storage/providers/${encodeURIComponent(id)}/test`, {
      method: 'POST',
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Health check failed.' };
    return { ok: true, provider: data.provider };
  } catch {
    return { ok: false, error: 'Network error testing cloud provider.' };
  }
}

export async function deleteCloudProviderApi(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/storage/providers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
    const data = await res.json();
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || 'Delete failed.' };
  } catch {
    return { ok: false, error: 'Network error deleting provider.' };
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadToMultiCloudApi(input: {
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  dataBase64?: string;
  externalUrl?: string;
  backupUrl?: string;
  targetProviderId?: string;
  creatorUsername?: string;
}): Promise<{ ok: boolean; object?: CloudStorageObject; error?: string }> {
  try {
    const res = await fetch('/api/storage/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      credentials: 'same-origin',
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Multi-cloud upload failed.' };
    return { ok: true, object: data.object };
  } catch {
    return { ok: false, error: 'Network error uploading to Multi-Cloud Storage.' };
  }
}

export async function deleteCloudObjectApi(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/storage/objects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
      credentials: 'same-origin',
    });
    const data = await res.json();
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || 'Delete failed.' };
  } catch {
    return { ok: false, error: 'Network error deleting cloud object.' };
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function isDirectPlayableMediaUrl(url: string, sourceType?: string): boolean {
  if (!url) return false;
  const lower = url.split('?')[0].toLowerCase();
  if (lower.startsWith('/api/storage/files/')) return true;
  if (lower.includes('/api/storage/files/')) return true;
  if (/\.(mp4|webm|ogg|ogv|mov|m4v)(\b|$)/i.test(lower)) return true;
  if (sourceType === 'multi_cloud_storage' && !lower.includes('youtube.com') && !lower.includes('archive.org/embed')) {
    return true;
  }
  return false;
}
