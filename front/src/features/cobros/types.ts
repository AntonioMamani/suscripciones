import type { TipoDescuento } from '@/features/combos';
import type { Recibo } from '@/features/recibos';
import type { PlanSuscripcion } from '@/features/suscripciones';

export type TipoCargo = 'MENSUAL' | 'ANUAL' | 'LICENCIA' | 'SOPORTE';
export type EstadoPeriodo = 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'VENCIDO' | 'ANULADO';
export type MetodoPago = 'EFECTIVO' | 'QR' | 'DEPOSITO_BANCARIO' | 'TRANSFERENCIA';

export interface DescuentoPeriodo {
  id_descuento_periodo: number;
  id_periodo: number;
  id_descuento_plan: number | null;
  nro_aplicacion: number | null;
  motivo: string;
  tipo_descuento: TipoDescuento;
  valor: string | number;
  monto_descontado: string | number;
}

export interface Cuota {
  id_cuota: number;
  id_periodo: number;
  nro_cuota: number;
  fecha_pago: string;
  metodo_pago: MetodoPago;
  monto_pagado: string | number;
  saldo_pendiente_resultante: string | number;
  nro_comprobante_pago: string | null;
  observaciones: string | null;
}

export interface Periodo {
  id_periodo: number;
  id_plan_suscripcion: number;
  tipo_cargo: TipoCargo;
  periodo_label?: string;
  fecha_inicio_periodo: string;
  fecha_fin_periodo: string | null;
  fecha_vencimiento: string | null;
  cantidad_unidades: number;
  precio_unitario: string | number;
  subtotal_periodo: string | number;
  descuento_total: string | number;
  total_periodo: string | number;
  monto_pagado_acumulado: string | number;
  saldo_pendiente: string | number;
  moneda: string;
  estado: EstadoPeriodo;
  observaciones: string | null;
  plan_suscripcion?: PlanSuscripcion;
  descuentos?: DescuentoPeriodo[];
  cuotas?: Cuota[];
  recibos?: Recibo[];
}
