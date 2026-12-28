import type { AuthConfig } from '@/shared/types/api';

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
