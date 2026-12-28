import type { ApiResponse, AuthConfig } from './types';

const STORAGE_KEY = 'suscripciones_auth';

export function cargarAuth(): AuthConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AuthConfig>;
      return {
        apiKey: parsed.apiKey ?? '',
        usuario: parsed.usuario ?? 'admin',
        sistema: parsed.sistema ?? '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { apiKey: '', usuario: 'admin', sistema: '' };
}

export function guardarAuth(auth: AuthConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

export function limpiarVacios<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

export function queryString(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const str = String(v).trim();
    if (str !== '') qs.set(k, str);
  }
  const built = qs.toString();
  return built ? `?${built}` : '';
}

export function hoyIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function apiRequest<T>(
  auth: AuthConfig,
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (auth.apiKey.trim()) headers['x-api-key'] = auth.apiKey.trim();
  if (auth.usuario.trim()) headers['x-usuario'] = auth.usuario.trim();
  if (auth.sistema.trim()) headers['x-sistema'] = auth.sistema.trim();
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`Respuesta inválida (${res.status}): ${text.slice(0, 120)}`);
    }
  }

  if (!res.ok) {
    const msg = Array.isArray(json.message)
      ? json.message.join(', ')
      : typeof json.message === 'string'
        ? json.message
        : `Error HTTP ${res.status}`;
    throw new Error(msg);
  }

  const parsed = json as unknown as ApiResponse<T>;
  if (parsed.isSuccess === false) {
    throw new Error(parsed.message || 'Operación rechazada');
  }
  return parsed;
}

/** Trae todas las páginas: los totales de la pantalla no pueden salir de una lista cortada. */
export async function traerTodo<T>(
  auth: AuthConfig,
  path: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const filas: T[] = [];
  for (let page = 1; ; page++) {
    const res = await apiRequest<T[]>(
      auth,
      'GET',
      `${path}${queryString({ ...params, page, limit: 200 })}`,
    );
    filas.push(...(res.data ?? []));
    if (!res.meta?.hasNext) return filas;
  }
}
