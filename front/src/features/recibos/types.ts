import type { EmpresaEmisora } from '@/features/emisora';

export interface ReciboDetalle {
  id_detalle_recibo: number;
  descripcion: string;
  unidades: number;
  precio_unitario: string | number;
  subtotal: string | number;
}

export interface Recibo {
  id_recibo: number;
  id_empresa_emisora: number;
  id_periodo: number;
  id_cuota: number | null;
  tipo_documento: 'PRERECIBO' | 'RECIBO';
  nro_recibo: string;
  fecha_emision: string;
  monto_total: string | number;
  moneda: string;
  estado: 'EMITIDO' | 'ANULADO';
  detalles?: ReciboDetalle[];
  empresa_emisora?: EmpresaEmisora;
}
