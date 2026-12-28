import { Prisma } from '@prisma/client';

export type EntidadDocumento = 'RECIBO' | 'PRERECIBO';

const ABREVIATURA: Record<EntidadDocumento, string> = {
  RECIBO: 'RC',
  PRERECIBO: 'PR',
};
const FORMATO = '{abreviatura}-{correlativo}/{anio}';

/**
 * Siguiente número del documento: RC-01/2026, RC-02/2026… Empieza de nuevo cada año, con el formato
 * del año anterior si se había cambiado.
 *
 * El upsert suma en la propia base, así que dos recibos a la vez nunca sacan el mismo número. Va dentro
 * de la transacción del recibo: si este falla, el número no se gasta.
 */
export async function siguienteNumero(
  tx: Prisma.TransactionClient,
  entidad: EntidadDocumento,
  usuario: string,
): Promise<string> {
  const anio = new Date().getUTCFullYear();
  const anterior = await tx.correlativos.findFirst({
    where: { entidad },
    orderBy: { anio: 'desc' },
  });
  const fila = await tx.correlativos.upsert({
    where: { entidad_anio: { entidad, anio } },
    create: {
      entidad,
      anio,
      nro_correlativo: 1,
      abreviatura: anterior?.abreviatura ?? ABREVIATURA[entidad],
      imprimir_formato: anterior?.imprimir_formato ?? FORMATO,
      usuario_registro: usuario,
    },
    update: {
      nro_correlativo: { increment: 1 },
      fecha_modificacion: new Date(),
      usuario_modificacion: usuario,
    },
  });
  return fila.imprimir_formato
    .replaceAll('{abreviatura}', fila.abreviatura)
    .replaceAll('{correlativo}', String(fila.nro_correlativo).padStart(2, '0'))
    .replaceAll('{anio}', String(anio));
}
