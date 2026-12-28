import type { Empresa } from '@/features/empresas';
import type { Plan } from '@/features/planes';

export interface PlanSuscripcion {
  id_plan_suscripcion: number;
  id_empresa: number;
  id_plan: number;
  fecha_inicio: string;
  fecha_fin: string | null;
  precio_final_acordado: string | number;
  soporte_cada_meses: number | null;
  precio_soporte: string | number | null;
  estado_plan: string;
  limites: Record<string, number> | null;
  opciones: Record<string, boolean> | null;
  esta_activo: boolean;
  empresa?: Empresa;
  plan?: Plan;
}
