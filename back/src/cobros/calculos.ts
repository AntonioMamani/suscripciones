import { formatearFecha, inicioDeDia } from 'src/utils/fechas-suscripcion';
import { calcularVencimiento } from './reglas-negocio';

export const r2 = (n: number) => Math.round(n * 100) / 100;

export type EstadoPeriodo = 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'VENCIDO';

/** Importe de la base (Decimal) o número. */
type Importe = number | { toNumber(): number };

export interface PromoDisponible {
  id_descuento_plan: number;
  nombre: string;
  tipo_descuento: string;
  valor: number;
  aplica_a: string;
  restantes: number;
  usados: Set<number>;
}

export function estadoSegunSaldo(
  saldo: number,
  pagado: number,
  vencimiento: Date | null,
  hoy: Date,
): EstadoPeriodo {
  if (saldo <= 0) return 'PAGADO';
  if (vencimiento && inicioDeDia(vencimiento) < hoy) return 'VENCIDO';
  return pagado > 0 ? 'PARCIAL' : 'PENDIENTE';
}

export function periodoLabel(p: {
  tipo_cargo: string;
  fecha_inicio_periodo: Date;
  fecha_fin_periodo: Date | null;
}): string {
  if (p.tipo_cargo === 'LICENCIA' || !p.fecha_fin_periodo) {
    return `Licencia desde ${formatearFecha(p.fecha_inicio_periodo)}`;
  }
  return `${formatearFecha(p.fecha_inicio_periodo)} - ${formatearFecha(p.fecha_fin_periodo)}`;
}

export function validarValorDescuento(
  tipo: string,
  valor: number,
): string | null {
  if (!Number.isFinite(valor) || valor <= 0)
    return 'El valor del descuento debe ser mayor a 0';
  if (tipo === 'PORCENTAJE' && valor > 100)
    return 'El porcentaje de descuento no puede superar el 100%';
  return null;
}

/** null si el tipo de cargo es compatible con el plan; si no, el mensaje de error. */
export function validarTipoCargo(
  s: {
    soporte_cada_meses: number | null;
    precio_soporte: Importe | null;
    plan: { tipo_plan: string; duracion_meses: number | null };
  },
  tipo: string,
): string | null {
  const tp = s.plan.tipo_plan;
  if (tp === 'PERPETUO') {
    if (tipo === 'LICENCIA') return null;
    if (tipo === 'SOPORTE') {
      return s.soporte_cada_meses && Number(s.precio_soporte)
        ? null
        : 'El plan no tiene soporte configurado (soporte_cada_meses / precio_soporte)';
    }
    return 'El plan PERPETUO solo admite cargos LICENCIA o SOPORTE';
  }
  if (!s.plan.duracion_meses)
    return `El plan ${tp} no tiene duracion_meses configurada`;
  return tipo === tp ? null : `El plan ${tp} solo admite cargos ${tp}`;
}

/**
 * Cuántas unidades se cobran. Este back no ve los vehículos ni almacenes de los otros sistemas,
 * así que en los planes POR_UNIDAD la cantidad tiene que llegar en la petición.
 */
export function resolverUnidades(
  plan: { modo_cobro: string; recurso_cobro: string | null },
  tipoCargo: string,
  recibidas?: number,
): { unidades: number } | { error: string } {
  const porUnidad =
    plan.modo_cobro === 'POR_UNIDAD' &&
    ['MENSUAL', 'ANUAL'].includes(tipoCargo);
  if (!porUnidad) {
    return recibidas !== undefined && recibidas !== 1
      ? { error: 'Este cargo es de precio fijo: no lleva cantidad_unidades' }
      : { unidades: 1 };
  }
  if (!recibidas) {
    return {
      error: `Debe indicar cantidad_unidades: este plan se cobra por ${plan.recurso_cobro ?? 'unidad'}`,
    };
  }
  return { unidades: recibidas };
}

/** Arma el periodo y sus descuentos. No toca la base. */
export function construirCargo(datos: {
  tipoCargo: string;
  inicio: Date;
  fin: Date | null;
  unidades: number;
  precio: number;
  promos: PromoDisponible[];
  hoy: Date;
}) {
  const { tipoCargo, inicio, fin, unidades, promos, hoy } = datos;
  const precio = r2(datos.precio);
  const subtotal = r2(unidades * precio);
  const vencimiento = calcularVencimiento(inicio, fin);
  let restante = subtotal;
  const descuentos: {
    id_descuento_plan: number;
    nro_aplicacion: number;
    motivo: string;
    tipo_descuento: string;
    valor: number;
    monto_descontado: number;
  }[] = [];
  for (const p of promos) {
    if (restante <= 0) break;
    if (
      p.restantes <= 0 ||
      (p.aplica_a !== 'TODOS' && p.aplica_a !== tipoCargo)
    )
      continue;
    const bruto =
      p.tipo_descuento === 'PORCENTAJE' ? (subtotal * p.valor) / 100 : p.valor;
    const monto = r2(Math.min(restante, bruto));
    let nro = 1;
    while (p.usados.has(nro)) nro++;
    restante = r2(restante - monto);
    descuentos.push({
      id_descuento_plan: p.id_descuento_plan,
      nro_aplicacion: nro,
      motivo: p.nombre,
      tipo_descuento: p.tipo_descuento,
      valor: p.valor,
      monto_descontado: monto,
    });
  }
  return {
    periodo: {
      tipo_cargo: tipoCargo,
      fecha_inicio_periodo: inicio,
      fecha_fin_periodo: fin,
      fecha_vencimiento: vencimiento,
      cantidad_unidades: unidades,
      precio_unitario: precio,
      subtotal_periodo: subtotal,
      descuento_total: r2(subtotal - restante),
      total_periodo: restante,
      saldo_pendiente: restante,
      estado: estadoSegunSaldo(restante, 0, vencimiento, hoy),
    },
    descuentos,
  };
}
