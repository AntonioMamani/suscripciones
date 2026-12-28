export type TipoDescuento = 'PORCENTAJE' | 'MONTO_FIJO';
export type AplicaA = 'MENSUAL' | 'ANUAL' | 'LICENCIA' | 'SOPORTE' | 'TODOS';

export interface DescuentoPlan {
  id_descuento_plan: number;
  id_plan_suscripcion: number;
  id_combo: number | null;
  nombre: string;
  tipo_descuento: TipoDescuento;
  valor: string | number;
  aplica_a: AplicaA;
  limite_periodos: number;
  esta_activo: boolean;
  periodos_aplicados?: number;
  periodos_restantes?: number;
  agotado?: boolean;
}

export interface Combo {
  id_combo: number;
  id_cliente: number;
  nombre: string;
  estado: 'ACTIVO' | 'FINALIZADO';
  fecha_fin: string | null;
  motivo_fin: string | null;
  descuentos?: DescuentoPlan[];
}
