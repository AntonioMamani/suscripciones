import type { EstadoPeriodo, TipoCargo } from '@/features/cobros';
import type { TipoPlan } from '@/features/planes';

export interface EstadoCuenta {
  nivel: 'AL_DIA' | 'POR_VENCER' | 'EN_MORA';
  mostrar_banner: boolean;
  bloquear: boolean;
  moneda: string;
  saldo_pendiente_total: number;
  monto_vencido: number;
  cantidad_vencidos: number;
  dias_mora: number;
  proximo_vencimiento: {
    id: number;
    periodo_label: string;
    fecha_vencimiento: string;
    saldo_pendiente: number;
    dias_para_vencer: number;
  } | null;
  periodos_pendientes: Array<{
    id_periodo: number;
    tipo_cargo: TipoCargo;
    periodo_label: string;
    fecha_vencimiento: string | null;
    total_periodo: string | number;
    monto_pagado_acumulado: string | number;
    saldo_pendiente: string | number;
    estado: EstadoPeriodo;
    moneda: string;
  }>;
  suscripcion: {
    id_plan_suscripcion: number;
    nombre_plan: string;
    tipo_plan: TipoPlan;
    estado_plan: string;
    fecha_inicio: string;
    fecha_fin: string | null;
    limites: Record<string, number>;
    opciones: Record<string, boolean>;
  } | null;
}
