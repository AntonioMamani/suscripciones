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

export interface Sistema {
  codigo: string;
  nombre: string;
  url_api: string | null;
  esta_activo: boolean;
  fecha_registro: string;
}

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

export interface Cliente {
  id_cliente: number;
  nombre: string;
  nit: string | null;
  correo: string | null;
  telefono: string | null;
  esta_activo: boolean;
  empresas?: Empresa[];
}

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

export interface EmpresaEmisora {
  id_empresa_emisora?: number;
  nombre: string;
  subtitulo: string | null;
  nit: string;
  direccion: string;
  telefono: string | null;
  correo: string | null;
  web: string | null;
  firma: string | null;
  eslogan: string | null;
  formas_pago: string | null;
  titular_cuenta: string | null;
  nro_cuenta: string | null;
  banco: string | null;
  logo: string | null;
}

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
