export interface PaginacionMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  isSuccess: boolean;
  message: string;
  data: T | null;
  error?: string;
  meta?: PaginacionMeta;
}

export interface AuthConfig {
  apiKey: string;
  usuario: string;
  sistema: string;
}
