/**
 * Decisiones del negocio que siguen abiertas. Hoy valen lo mismo que en logística;
 * cuando se decidan, se cambian aquí.
 */
export const REGLAS_NEGOCIO = {
  /** 'FIN': el periodo vence cuando termina (hoy). 'INICIO': vence al empezar, se cobra por adelantado. */
  vencimiento: 'FIN' as 'FIN' | 'INICIO',
  /** false: la mora solo avisa (hoy). true: estado-cuenta responde bloquear=true si hay deuda vencida. */
  bloquearPorMora: false as boolean,
};

// Sin interruptor porque aún no existen, igual que en logística:
// - Crear periodos solos: hoy se crean a mano con POST /periodos. Para los planes POR_UNIDAD hará falta
//   además que cada sistema informe su cantidad.
// - Hacer cumplir límites: estado-cuenta entrega los límites vigentes; cada sistema debe aplicarlos.

/** Sin fecha de fin (LICENCIA) siempre vence al inicio. */
export function calcularVencimiento(inicio: Date, fin: Date | null): Date {
  return REGLAS_NEGOCIO.vencimiento === 'INICIO' ? inicio : (fin ?? inicio);
}
