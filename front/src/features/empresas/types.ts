export interface Empresa {
  id_empresa: number;
  sistema: string;
  id_cliente: number | null;
  id_externo: string;
  nombre: string;
  nit: string | null;
  correo: string | null;
  telefono: string | null;
  esta_activo: boolean;
  fecha_registro: string;
}
