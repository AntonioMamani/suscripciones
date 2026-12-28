import { Prisma } from '@prisma/client';
import {
  finDeDia,
  inicioDeDia,
  sumarMesesCorrido,
} from 'src/utils/fechas-suscripcion';

type Tx = Prisma.TransactionClient;

/**
 * Pone en fila los cobros de una misma suscripción: si llegan dos a la vez, el segundo espera
 * y lee los saldos ya actualizados. Va al inicio de la transacción, antes de leer.
 */
export async function bloquearSuscripcion(
  tx: Tx,
  idPlanSuscripcion: number,
): Promise<void> {
  await tx.$queryRaw`
    SELECT id_plan_suscripcion FROM planes_suscripcion
    WHERE id_plan_suscripcion = ${idPlanSuscripcion} FOR UPDATE`;
}

/** Lo mismo, ubicando la suscripción por uno de sus periodos. */
export async function bloquearPorPeriodo(
  tx: Tx,
  idPeriodo: number,
): Promise<void> {
  await tx.$queryRaw`
    SELECT id_plan_suscripcion FROM planes_suscripcion
    WHERE id_plan_suscripcion = (SELECT id_plan_suscripcion FROM periodos WHERE id_periodo = ${idPeriodo})
    FOR UPDATE`;
}

/** Hasta cuándo está cubierta: primera duración contratada + periodos pagados seguidos. */
export async function calcularFechaFinCobertura(
  tx: Tx,
  s: {
    id_plan_suscripcion: number;
    fecha_inicio: Date;
    plan: { duracion_meses: number | null };
  },
): Promise<Date | null> {
  const periodos = await tx.periodos.findMany({
    where: {
      id_plan_suscripcion: s.id_plan_suscripcion,
      esta_activo: true,
      tipo_cargo: { in: ['MENSUAL', 'ANUAL'] },
    },
    select: { estado: true, fecha_fin_periodo: true },
    orderBy: { fecha_inicio_periodo: 'asc' },
  });
  let cobertura = s.plan.duracion_meses
    ? finDeDia(
        sumarMesesCorrido(inicioDeDia(s.fecha_inicio), s.plan.duracion_meses),
      )
    : null;
  for (const p of periodos) {
    if (p.estado !== 'PAGADO' || !p.fecha_fin_periodo) break;
    const fin = finDeDia(p.fecha_fin_periodo);
    if (!cobertura || fin > cobertura) cobertura = fin;
  }
  return cobertura;
}

export async function actualizarFechaFin(
  tx: Tx,
  idPlanSuscripcion: number,
  fechaFin: Date,
  usuario: string,
) {
  await tx.planes_suscripcion.update({
    where: { id_plan_suscripcion: idPlanSuscripcion },
    data: {
      fecha_fin: fechaFin,
      fecha_modificacion: new Date(),
      usuario_modificacion: usuario,
    },
  });
}

/** Al quedar pagado un periodo: solo extiende, nunca acorta una fecha de fin puesta a mano. */
export async function extenderCobertura(
  tx: Tx,
  s: Parameters<typeof calcularFechaFinCobertura>[1] & {
    fecha_fin: Date | null;
  },
  usuario: string,
) {
  const cobertura = await calcularFechaFinCobertura(tx, s);
  if (cobertura && (!s.fecha_fin || cobertura > s.fecha_fin))
    await actualizarFechaFin(tx, s.id_plan_suscripcion, cobertura, usuario);
}

/** Anula los recibos activos que cumplan el filtro. */
export async function anularRecibos(
  tx: Tx,
  where: Prisma.recibosWhereInput,
  usuario: string,
) {
  await tx.recibos.updateMany({
    where: { ...where, esta_activo: true },
    data: {
      estado: 'ANULADO',
      esta_activo: false,
      fecha_eliminacion: new Date(),
      usuario_eliminacion: usuario,
    },
  });
}
