export type TipoPlan = 'MENSUAL' | 'ANUAL' | 'PERPETUO';
export type ModoCobro = 'FIJO' | 'POR_UNIDAD';

export interface Plan {
  id_plan: number;
  sistema: string;
  nombre_plan: string;
  descripcion: string | null;
  tipo_plan: TipoPlan;
  duracion_meses: number | null;
  precio: string | number;
  moneda: string;
  modo_cobro: ModoCobro;
  recurso_cobro: string | null;
  limites: Record<string, number> | null;
  opciones: Record<string, boolean> | null;
  esta_activo: boolean;
}
