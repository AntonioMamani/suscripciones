import { Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/**
 * Pone en fila los cambios de combos de un cliente. Orden de bloqueo: primero el cliente y después
 * sus suscripciones por ID, para que dos operaciones no se esperen entre sí.
 */
export async function bloquearCliente(tx: Tx, idCliente: number) {
  await tx.$queryRaw`SELECT id_cliente FROM clientes WHERE id_cliente = ${idCliente} FOR UPDATE`;
}

/** Así un periodo que se está creando a la vez termina antes, o ya ve el cambio de descuentos. */
export async function bloquearSuscripciones(tx: Tx, ids: number[]) {
  await tx.$queryRaw`
    SELECT id_plan_suscripcion FROM planes_suscripcion
    WHERE id_plan_suscripcion IN (${Prisma.join(ids)})
    ORDER BY id_plan_suscripcion FOR UPDATE`;
}

/** Combos activos en los que participan estas suscripciones. */
export async function combosActivosDe(tx: Tx, idsSuscripcion: number[]) {
  const promos = await tx.descuentos_plan.findMany({
    where: {
      id_plan_suscripcion: { in: idsSuscripcion },
      id_combo: { not: null },
    },
    select: { id_combo: true },
  });
  return tx.combos.findMany({
    where: {
      id_combo: { in: promos.map((p) => p.id_combo!) },
      estado: 'ACTIVO',
    },
    include: { descuentos: true },
  });
}

/** Cierra el combo y desactiva los descuentos que quedaban. Los periodos ya creados no cambian. */
export async function finalizarCombo(
  tx: Tx,
  combo: {
    id_combo: number;
    descuentos: { id_plan_suscripcion: number }[];
  },
  motivo: string,
  usuario: string,
) {
  await bloquearSuscripciones(
    tx,
    combo.descuentos.map((d) => d.id_plan_suscripcion),
  );
  const ahora = new Date();
  await tx.descuentos_plan.updateMany({
    where: { id_combo: combo.id_combo, esta_activo: true },
    data: {
      esta_activo: false,
      fecha_eliminacion: ahora,
      usuario_eliminacion: usuario,
    },
  });
  return tx.combos.update({
    where: { id_combo: combo.id_combo },
    data: {
      estado: 'FINALIZADO',
      fecha_fin: ahora,
      motivo_fin: motivo,
      fecha_modificacion: ahora,
      usuario_modificacion: usuario,
    },
  });
}

/** Devuelve los nombres de los combos que se cerraron. */
export async function finalizarCombosDeSuscripcion(
  tx: Tx,
  idPlanSuscripcion: number,
  idCliente: number | null,
  usuario: string,
): Promise<string[]> {
  if (!idCliente) return [];
  await bloquearCliente(tx, idCliente);
  const combos = await combosActivosDe(tx, [idPlanSuscripcion]);
  for (const combo of combos) {
    await finalizarCombo(
      tx,
      combo,
      `Baja de la suscripción ${idPlanSuscripcion}`,
      usuario,
    );
  }
  return combos.map((c) => c.nombre);
}
