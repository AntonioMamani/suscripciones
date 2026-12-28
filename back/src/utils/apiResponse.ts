import type { PaginacionMeta } from 'src/common/pagination/paginacion';

export class ApiResponse<T> {
  isSuccess: boolean;
  data: T | null;
  message: string;
  error?: string;
  meta?: PaginacionMeta;

  constructor(
    isSuccess: boolean,
    message: string,
    data: T,
    error?: string,
    meta?: PaginacionMeta,
  ) {
    this.isSuccess = isSuccess;
    this.message = message;
    this.data = data;
    this.error = error;
    this.meta = meta;
  }
}

export function exito<T>(
  message: string,
  data: T,
  meta?: PaginacionMeta,
): ApiResponse<T> {
  return { isSuccess: true, message, data, ...(meta ? { meta } : {}) };
}

/** Regla de negocio que no se cumple: responde isSuccess=false, igual que logística. */
export function fallo(message: string): ApiResponse<any> {
  return { isSuccess: false, message, data: null };
}
