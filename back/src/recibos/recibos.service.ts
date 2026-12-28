import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { periodoLabel } from 'src/cobros/calculos';
import { anularRecibos, bloquearPorPeriodo } from 'src/cobros/suscripcion-tx';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { EmpresasEmisorasService } from 'src/empresas-emisoras/empresas-emisoras.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import { ListarRecibosQueryDto } from './dto/recibos.dto';
import { siguienteNumero } from './numeracion';

const COMPLETO = { detalles: true, empresa_emisora: true } as const;

@Injectable()
export class RecibosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emisoras: EmpresasEmisorasService,
  ) {}

  async listar(query: ListarRecibosQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where: Prisma.recibosWhereInput = {
      esta_activo: true,
      id_periodo: query.id_periodo,
      tipo_documento: query.tipo_documento,
      periodo: {
        plan_suscripcion: {
          empresa: { sistema: query.sistema, id_externo: query.id_externo },
        },
      },
    };
    const [total, data] = await Promise.all([
      this.prisma.client.recibos.count({ where }),
      this.prisma.client.recibos.findMany({
        where,
        include: COMPLETO,
        orderBy: { id_recibo: 'desc' },
        skip,
        take,
      }),
    ]);
    return exito(
      'Recibos obtenidos exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  /** Aviso de cobro por el saldo del periodo. Reemplaza al pre-recibo anterior. */
  async emitirPrerecibo(idPeriodo: number, usuario: string) {
    const emisora = await this.emisoras.buscarActiva();
    if (!emisora) return fallo('No hay empresa emisora activa');

    return this.prisma.client.$transaction(async (tx) => {
      await bloquearPorPeriodo(tx, idPeriodo);
      const periodo = await tx.periodos.findFirst({
        where: { id_periodo: idPeriodo, esta_activo: true },
        include: {
          plan_suscripcion: { include: { plan: true } },
          descuentos: { where: { esta_activo: true } },
        },
      });
      if (!periodo)
        throw new NotFoundException(
          `Periodo con ID ${idPeriodo} no encontrado`,
        );
      if (periodo.estado === 'PAGADO')
        return fallo('No se puede emitir pre-recibo de un periodo PAGADO');

      const label = periodoLabel(periodo);
      const pagado = Number(periodo.monto_pagado_acumulado);
      const resta = (descripcion: string, monto: number) => ({
        descripcion,
        unidades: 1,
        precio_unitario: -monto,
        subtotal: -monto,
      });

      await anularRecibos(
        tx,
        { id_periodo: idPeriodo, tipo_documento: 'PRERECIBO' },
        usuario,
      );
      const recibo = await tx.recibos.create({
        data: {
          id_empresa_emisora: emisora.id_empresa_emisora,
          id_periodo: idPeriodo,
          tipo_documento: 'PRERECIBO',
          nro_recibo: await siguienteNumero(tx, 'PRERECIBO', usuario),
          fecha_emision: new Date(),
          monto_total: periodo.saldo_pendiente,
          moneda: periodo.moneda,
          usuario_registro: usuario,
          detalles: {
            create: [
              {
                descripcion: `${periodo.tipo_cargo} — ${periodo.plan_suscripcion.plan.nombre_plan} (${label})`,
                unidades: periodo.cantidad_unidades,
                precio_unitario: periodo.precio_unitario,
                subtotal: periodo.subtotal_periodo,
              },
              ...periodo.descuentos.map((d) =>
                resta(
                  `Descuento: ${d.motivo}${d.tipo_descuento === 'PORCENTAJE' ? ` (${Number(d.valor)}%)` : ''}`,
                  Number(d.monto_descontado),
                ),
              ),
              ...(pagado > 0 ? [resta('Pagos a cuenta', pagado)] : []),
            ],
          },
        },
        include: COMPLETO,
      });
      return exito(`Pre-recibo ${recibo.nro_recibo} emitido exitosamente`, {
        ...recibo,
        periodo_label: label,
      });
    });
  }

  /** Recibo de una cuota pagada. Se llama dentro de la transacción que registra el pago. */
  async emitirReciboCuota(
    tx: Prisma.TransactionClient,
    datos: {
      id_empresa_emisora: number;
      id_periodo: number;
      id_cuota: number;
      monto: number;
      moneda: string;
      descripcion: string;
    },
    usuario: string,
  ) {
    const { monto, descripcion, ...resto } = datos;
    return tx.recibos.create({
      data: {
        ...resto,
        tipo_documento: 'RECIBO',
        nro_recibo: await siguienteNumero(tx, 'RECIBO', usuario),
        fecha_emision: new Date(),
        monto_total: monto,
        usuario_registro: usuario,
        detalles: {
          create: [
            {
              descripcion,
              unidades: 1,
              precio_unitario: monto,
              subtotal: monto,
            },
          ],
        },
      },
      include: COMPLETO,
    });
  }
}
