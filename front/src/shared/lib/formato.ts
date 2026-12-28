import { hoyIso } from '@/shared/api/client';

type Importe = string | number | null | undefined;

const NOMBRES_SISTEMA: Record<string, string> = {
  LOGISTICA: 'Logística',
  PLANNER: 'Planner',
  INVENTARIO: 'Inventario',
};

const ETIQUETAS: Record<string, string> = {
  MENSUAL: 'Mensual',
  ANUAL: 'Anual',
  PERPETUO: 'Licencia sin vencimiento',
  LICENCIA: 'Licencia',
  SOPORTE: 'Soporte',
  TODOS: 'Todos los cobros',
  QR: 'QR',
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  DEPOSITO_BANCARIO: 'Depósito',
  RECIBO: 'Recibo',
  PRERECIBO: 'Pre-recibo',
};

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();

export const nombreSistema = (codigo?: string | null) =>
  codigo ? (NOMBRES_SISTEMA[codigo] ?? capitalizar(codigo.replace(/_/g, ' '))) : '—';

export const etiqueta = (valor: string) =>
  ETIQUETAS[valor] ?? capitalizar(valor.replace(/_/g, ' '));

/** "unidades_arrastre" → "Unidades arrastre" */
export const nombreCaracteristica = (clave: string) =>
  capitalizar(clave.replace(/_/g, ' ')).replace(/\b(gps|u?eps|peps)\b/gi, (s) => s.toUpperCase());

export function dinero(valor: Importe, moneda = 'BOB'): string {
  const n = Number(valor ?? 0);
  const [enteros, decimales] = Math.abs(n).toFixed(2).split('.');
  const miles = enteros.replace(/\B(?=(\d{3})+$)/g, '.');
  const signo = n < 0 ? '−' : '';
  return `${signo}${moneda === 'BOB' ? 'Bs' : moneda} ${miles}${decimales === '00' ? '' : `,${decimales}`}`;
}

/** Suma sin mezclar monedas: "Bs 900 + USD 50". */
export function sumarDinero(filas: Array<{ monto: Importe; moneda: string }>): string {
  const totales = new Map<string, number>();
  for (const f of filas) totales.set(f.moneda, (totales.get(f.moneda) ?? 0) + Number(f.monto ?? 0));
  const partes = [...totales].filter(([, total]) => total !== 0);
  return partes.length ? partes.map(([m, total]) => dinero(total, m)).join(' + ') : dinero(0);
}

export const soloFecha = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

export function fecha(iso?: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = soloFecha(iso).split('-');
  return `${d}/${m}/${a}`;
}

export function mesDe(iso: string): string {
  const [a, m] = iso.split('-');
  return `${MESES[Number(m) - 1]} ${a}`;
}

/** Qué cubre el cobro, dicho como lo diría una persona. */
export function nombrePeriodo(p: {
  tipo_cargo: string;
  fecha_inicio_periodo: string;
  fecha_fin_periodo: string | null;
}): string {
  if (p.tipo_cargo === 'LICENCIA') return 'Licencia';
  if (p.tipo_cargo === 'MENSUAL' && soloFecha(p.fecha_inicio_periodo).endsWith('-01'))
    return mesDe(p.fecha_inicio_periodo);
  const rango = `${fecha(p.fecha_inicio_periodo)} al ${fecha(p.fecha_fin_periodo)}`;
  return p.tipo_cargo === 'MENSUAL' ? rango : `${etiqueta(p.tipo_cargo)}, ${rango}`;
}

export const debe = (p: { estado: string; saldo_pendiente: Importe }) =>
  p.estado !== 'ANULADO' && Number(p.saldo_pendiente) > 0;

/** Se compara la fecha y no el estado guardado, que solo cambia con la tarea diaria del back. */
export const estaVencido = (p: {
  estado: string;
  saldo_pendiente: Importe;
  fecha_vencimiento: string | null;
}) => debe(p) && !!p.fecha_vencimiento && soloFecha(p.fecha_vencimiento) < hoyIso();

export const textoDescuento = (d: { tipo_descuento: string; valor: Importe }, moneda = 'BOB') =>
  d.tipo_descuento === 'PORCENTAJE' ? `${Number(d.valor)} %` : dinero(d.valor, moneda);

export const nombreSuscripcion = (s: {
  id_plan_suscripcion: number;
  empresa?: { nombre: string; sistema: string };
  plan?: { nombre_plan: string };
}) =>
  `${s.empresa?.nombre ?? `Suscripción ${s.id_plan_suscripcion}`} · ${nombreSistema(s.empresa?.sistema)} · ${s.plan?.nombre_plan ?? ''}`;

const ordenado = (o: object | null | undefined) =>
  JSON.stringify(Object.entries(o ?? {}).sort(([a], [b]) => a.localeCompare(b)));

export const mismoContenido = (a: object | null | undefined, b: object | null | undefined) =>
  ordenado(a) === ordenado(b);
