import { registerDecorator } from 'class-validator';

export const REGEX_FECHA_CALENDARIO = /^\d{4}-\d{2}-\d{2}$/;

/** Valida que el valor sea una fecha de calendario pura YYYY-MM-DD existente (sin hora ni zona). */
export function esFechaCalendarioValida(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !REGEX_FECHA_CALENDARIO.test(valor))
    return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

/** Decorador DTO para fechas de calendario puras YYYY-MM-DD (rechaza ISO con hora). */
export function IsFechaCalendario(campo: string) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFechaCalendario',
      target: object.constructor,
      propertyName,
      options: {
        message: `${campo} debe ser una fecha válida en formato YYYY-MM-DD (sin hora)`,
      },
      validator: {
        validate: (value: unknown) => esFechaCalendarioValida(value),
      },
    });
  };
}

/**
 * Normaliza a inicio del día en UTC (YYYY-MM-DDT00:00:00.000Z).
 * ponytail: "hoy" es el día UTC; un cliente en UTC-4 pasa a vencido a las 20:00 de su día de
 * vencimiento. Si hiciera falta, evolucionar a una zona horaria por empresa.
 */
export function inicioDeDia(fecha: Date | string): Date {
  if (typeof fecha === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha.trim());
    if (match) {
      return new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      );
    }
  }
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return d;
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

/** Normaliza a fin del día en UTC (YYYY-MM-DDT23:59:59.999Z). */
export function finDeDia(fecha: Date | string): Date {
  const d = inicioDeDia(fecha);
  if (Number.isNaN(d.getTime())) return d;
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

const DESFASE_BOLIVIA_MS = 4 * 60 * 60 * 1000;

/**
 * Día de Bolivia (UTC-4) de un momento, a las 00:00 UTC, para compararlo con fechas guardadas sin hora.
 * Una fecha sin hora ya es un día y se devuelve igual.
 */
export function diaBolivia(momento: Date = new Date()): Date {
  if (momento.getTime() % (24 * 60 * 60 * 1000) === 0) return momento;
  return inicioDeDia(new Date(momento.getTime() - DESFASE_BOLIVIA_MS));
}

/** Último instante, en hora de Bolivia, de una fecha guardada sin hora. */
export function finDeDiaBolivia(fecha: Date): Date {
  return new Date(finDeDia(fecha).getTime() + DESFASE_BOLIVIA_MS);
}

/** Suma meses conservando el día en UTC; si el mes destino es más corto, usa su último día. */
export function sumarMesesCorrido(fecha: Date, meses: number): Date {
  const base = new Date(fecha);
  const dia = base.getUTCDate();
  const resultado = new Date(
    Date.UTC(
      base.getUTCFullYear(),
      base.getUTCMonth() + meses,
      1,
      base.getUTCHours(),
      base.getUTCMinutes(),
      base.getUTCSeconds(),
      base.getUTCMilliseconds(),
    ),
  );
  const ultimoDiaMes = new Date(
    Date.UTC(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, 0),
  ).getUTCDate();
  resultado.setUTCDate(Math.min(dia, ultimoDiaMes));
  return resultado;
}

/** DD/MM/YYYY en UTC. */
export function formatearFecha(
  fecha: Date | string | null | undefined,
): string {
  if (!fecha) return '';
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}
