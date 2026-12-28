import type { Empresa } from '@/features/empresas';

export interface Cliente {
  id_cliente: number;
  nombre: string;
  nit: string | null;
  correo: string | null;
  telefono: string | null;
  esta_activo: boolean;
  empresas?: Empresa[];
}
