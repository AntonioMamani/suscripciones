import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  construirCargo,
  estadoSegunSaldo,
  periodoLabel,
  PromoDisponible,
  r2,
  resolverUnidades,
  validarTipoCargo,
  validarValorDescuento,
} from 'src/cobros/calculos';
import {
  actualizarFechaFin,
  anularRecibos,
  bloquearPorPeriodo,
  bloquearSuscripcion,
  calcularFechaFinCobertura,
  extenderCobertura,
} from 'src/cobros/suscripcion-tx';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import {
  finDeDia,
  formatearFecha,
  inicioDeDia,
  sumarMesesCorrido,
} from 'src/utils/fechas-suscripcion';
import {
  CrearPeriodoDto,
  DescuentoPeriodoDto,
  ListarPeriodosQueryDto,
} from './dto/periodos.dto';

const CON_COBERTURA = ['MENSUAL', 'ANUAL'];

@Injectable()
export class PeriodosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarPeriodosQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where: Prisma.periodosWhereInput = {
      estado: query.estado ?? { not: 'ANULADO' },
      tipo_cargo: query.tipo_cargo,
      id_plan_suscripcion: query.id_plan_suscripcion,
      plan_suscripcion: {
        empresa: { sistema: query.sistema, id_externo: query.id_externo },
      },
    };
    const [total, filas] = await Promise.all([
      this.prisma.client.periodos.count({ where }),
      this.prisma.client.periodos.findMany({
        where,
        include: {
          plan_suscripcion: { include: { empresa: true, plan: true } },
          descuentos: { where: { esta_activo: true } },
          cuotas: {
            where: { esta_activo: true },
            orderBy: { nro_cuota: 'asc' },
          },
          recibos: {
            where: { esta_activo: true },
            include: { detalles: true, empresa_emisora: true },
          },
        },
        orderBy: { id_periodo: 'desc' },
        skip,
        take,
      }),
    ]);
    return exito(
      'Periodos obtenidos exitosamente',
      filas.map(conLabel),
      construirMeta(total, page, limit),
    );
  }

  async crear(dto: CrearPeriodoDto, usuario: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const id_plan_suscripcion = dto.id_plan_suscripcion;
      await bloquearSuscripcion(tx, id_plan_suscripcion);
      const s = await tx.planes_suscripcion.findFirst({
        where: { id_plan_suscripcion, esta_activo: true },
        include: { plan: true },
      });
      if (!s)
        return fallo(
          `La suscripción ${id_plan_suscripcion} no existe o está inactiva`,
        );

      const error = validarTipoCargo(s, dto.tipo_cargo);
      if (error) return fallo(error);
      const cantidad = resolverUnidades(
        s.plan,
        dto.tipo_cargo,
        dto.cantidad_unidades,
      );
      if ('error' in cantidad) return fallo(cantidad.error);

      const inicio = inicioDeDia(dto.fecha_inicio_periodo);
      const existente = await tx.periodos.findFirst({
        where: {
          id_plan_suscripcion,
          tipo_cargo: dto.tipo_cargo,
          esta_activo: true,
          // La licencia se cobra una sola vez, sin importar la fecha
          ...(dto.tipo_cargo === 'LICENCIA'
            ? {}
            : { fecha_inicio_periodo: inicio }),
        },
      });
      if (existente) {
        return fallo(
          dto.tipo_cargo === 'LICENCIA'
            ? 'Ya existe una LICENCIA activa para esta suscripción'
            : `Ya existe un periodo ${dto.tipo_cargo} con inicio ${formatearFecha(inicio)}`,
        );
      }

      const meses =
        dto.tipo_cargo === 'SOPORTE'
          ? s.soporte_cada_meses
          : dto.tipo_cargo === 'LICENCIA'
            ? null
            : s.plan.duracion_meses;
      const { periodo, descuentos } = construirCargo({
        tipoCargo: dto.tipo_cargo,
        inicio,
        fin: meses ? sumarMesesCorrido(inicio, meses) : null,
        unidades: cantidad.unidades,
        precio:
          dto.precio_unitario ??
          Number(
            dto.tipo_cargo === 'SOPORTE'
              ? s.precio_soporte
              : s.precio_final_acordado,
          ),
        promos: await this.cargarPromos(tx, id_plan_suscripcion),
        hoy: inicioDeDia(new Date()),
      });

      const creado = await tx.periodos.create({
        data: {
          ...periodo,
          id_plan_suscripcion,
          moneda: s.plan.moneda,
          observaciones: dto.observaciones ?? null,
          usuario_registro: usuario,
          descuentos: {
            create: descuentos.map((d) => ({
              ...d,
              usuario_registro: usuario,
            })),
          },
        },
        include: { descuentos: true },
      });
      // Crear un periodo no extiende la cobertura: eso pasa al pagarlo. Con 100% de descuento ya nace pagado.
      if (
        creado.estado === 'PAGADO' &&
        CON_COBERTURA.includes(creado.tipo_cargo)
      )
        await extenderCobertura(tx, s, usuario);
      return exito('Periodo creado exitosamente', conLabel(creado));
    });
  }

  async anular(id: number, usuario: string) {
    return this.prisma.client.$transaction(async (tx) => {
      await bloquearPorPeriodo(tx, id);
      const periodo = await tx.periodos.findFirst({
        where: { id_periodo: id, esta_activo: true },
        include: {
          cuotas: { where: { esta_activo: true } },
          plan_suscripcion: { include: { plan: true } },
        },
      });
      if (!periodo)
        throw new NotFoundException(`Periodo con ID ${id} no encontrado`);
      if (periodo.cuotas.length > 0) {
        return fallo(
          'El periodo tiene cuotas registradas; anule primero las cuotas',
        );
      }

      const baja = {
        esta_activo: false,
        fecha_eliminacion: new Date(),
        usuario_eliminacion: usuario,
      };
      await tx.descuentos_periodo.updateMany({
        where: { id_periodo: id, esta_activo: true },
        data: baja,
      });
      await anularRecibos(tx, { id_periodo: id }, usuario);
      const anulado = await tx.periodos.update({
        where: { id_periodo: id },
        data: { ...baja, estado: 'ANULADO' },
      });

      // Si la cobertura terminaba justo con este periodo, se recalcula sin él.
      const s = periodo.plan_suscripcion;
      const dabaCobertura =
        CON_COBERTURA.includes(periodo.tipo_cargo) &&
        s.fecha_fin &&
        periodo.fecha_fin_periodo &&
        finDeDia(s.fecha_fin).getTime() ===
          finDeDia(periodo.fecha_fin_periodo).getTime();
      if (dabaCobertura) {
        const cobertura = await calcularFechaFinCobertura(tx, s);
        if (cobertura)
          await actualizarFechaFin(
            tx,
            s.id_plan_suscripcion,
            cobertura,
            usuario,
          );
      }
      return exito(`Periodo ${id} anulado exitosamente`, anulado);
    });
  }

  async agregarDescuento(
    id: number,
    dto: DescuentoPeriodoDto,
    usuario: string,
  ) {
    const tipo = dto.tipo_descuento ?? 'PORCENTAJE';
    const error = validarValorDescuento(tipo, dto.valor);
    if (error) return fallo(error);

    return this.prisma.client.$transaction(async (tx) => {
      const periodo = await this.bloquearSinPagos(tx, id);
      if (!periodo)
        return fallo(
          'Solo se pueden modificar descuentos de periodos sin pagos',
        );

      const bruto =
        tipo === 'PORCENTAJE'
          ? (Number(periodo.subtotal_periodo) * dto.valor) / 100
          : dto.valor;
      const monto = r2(Math.min(bruto, Number(periodo.total_periodo)));
      if (monto <= 0)
        return fallo('El periodo ya no tiene saldo para descontar');

      await tx.descuentos_periodo.create({
        data: {
          id_periodo: id,
          motivo: dto.motivo.trim(),
          tipo_descuento: tipo,
          valor: dto.valor,
          monto_descontado: monto,
          usuario_registro: usuario,
        },
      });
      return exito(
        'Descuento aplicado al periodo exitosamente',
        await this.recalcular(tx, id, usuario),
      );
    });
  }

  async quitarDescuento(id: number, idDescuento: number, usuario: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const periodo = await this.bloquearSinPagos(tx, id);
      if (!periodo)
        return fallo(
          'Solo se pueden modificar descuentos de periodos sin pagos',
        );

      const { count } = await tx.descuentos_periodo.updateMany({
        where: {
          id_descuento_periodo: idDescuento,
          id_periodo: id,
          esta_activo: true,
        },
        data: {
          esta_activo: false,
          fecha_eliminacion: new Date(),
          usuario_eliminacion: usuario,
        },
      });
      if (!count)
        throw new NotFoundException(
          `Descuento de periodo con ID ${idDescuento} no encontrado`,
        );
      return exito(
        'Descuento retirado del periodo exitosamente',
        await this.recalcular(tx, id, usuario),
      );
    });
  }

  /** Pasa a VENCIDO lo que ya pasó su fecha. Lo llama la tarea diaria. */
  async marcarVencidos(): Promise<number> {
    const { count } = await this.prisma.client.periodos.updateMany({
      where: {
        esta_activo: true,
        estado: { in: ['PENDIENTE', 'PARCIAL'] },
        fecha_vencimiento: { lt: inicioDeDia(new Date()) },
      },
      data: {
        estado: 'VENCIDO',
        fecha_modificacion: new Date(),
        usuario_modificacion: 'sistema',
      },
    });
    return count;
  }

  private async cargarPromos(
    tx: Prisma.TransactionClient,
    id_plan_suscripcion: number,
  ): Promise<PromoDisponible[]> {
    const promos = await tx.descuentos_plan.findMany({
      where: { id_plan_suscripcion, esta_activo: true },
      include: {
        descuentos_periodos: {
          where: { esta_activo: true },
          select: { nro_aplicacion: true },
        },
      },
      orderBy: { id_descuento_plan: 'asc' },
    });
    return promos.map((p) => ({
      id_descuento_plan: p.id_descuento_plan,
      nombre: p.nombre,
      tipo_descuento: p.tipo_descuento,
      valor: Number(p.valor),
      aplica_a: p.aplica_a,
      restantes: Math.max(0, p.limite_periodos - p.descuentos_periodos.length),
      usados: new Set(p.descuentos_periodos.map((d) => d.nro_aplicacion ?? 0)),
    }));
  }

  /** El periodo si todavía no tiene pagos; null si ya no se puede tocar. */
  private async bloquearSinPagos(tx: Prisma.TransactionClient, id: number) {
    await bloquearPorPeriodo(tx, id);
    const periodo = await tx.periodos.findFirst({
      where: { id_periodo: id, esta_activo: true },
    });
    if (!periodo)
      throw new NotFoundException(`Periodo con ID ${id} no encontrado`);
    const editable =
      // PAGADO sin pagos = cubierto por un descuento del 100%
      ['PENDIENTE', 'VENCIDO', 'PAGADO'].includes(periodo.estado) &&
      Number(periodo.monto_pagado_acumulado) === 0;
    return editable ? periodo : null;
  }

  /** Recalcula total y saldo con los descuentos activos. Los pre-recibos ya emitidos quedan anulados. */
  private async recalcular(
    tx: Prisma.TransactionClient,
    id: number,
    usuario: string,
  ) {
    await anularRecibos(
      tx,
      { id_periodo: id, tipo_documento: 'PRERECIBO' },
      usuario,
    );
    const periodo = await tx.periodos.findUniqueOrThrow({
      where: { id_periodo: id },
      include: {
        descuentos: { where: { esta_activo: true } },
        plan_suscripcion: { include: { plan: true } },
      },
    });
    const subtotal = Number(periodo.subtotal_periodo);
    const suma = periodo.descuentos.reduce(
      (acc, d) => acc + Number(d.monto_descontado),
      0,
    );
    const descuento_total = r2(Math.min(suma, subtotal));
    const total_periodo = r2(subtotal - descuento_total);
    const pagado = Number(periodo.monto_pagado_acumulado);
    const saldo_pendiente = r2(total_periodo - pagado);
    const actualizado = await tx.periodos.update({
      where: { id_periodo: id },
      data: {
        descuento_total,
        total_periodo,
        saldo_pendiente,
        estado: estadoSegunSaldo(
          saldo_pendiente,
          pagado,
          periodo.fecha_vencimiento,
          inicioDeDia(new Date()),
        ),
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
      include: { descuentos: { where: { esta_activo: true } } },
    });
    if (CON_COBERTURA.includes(periodo.tipo_cargo)) {
      const s = periodo.plan_suscripcion;
      if (actualizado.estado === 'PAGADO') {
        await extenderCobertura(tx, s, usuario);
      } else if (periodo.estado === 'PAGADO') {
        const cobertura = await calcularFechaFinCobertura(tx, s);
        if (cobertura)
          await actualizarFechaFin(
            tx,
            s.id_plan_suscripcion,
            cobertura,
            usuario,
          );
      }
    }
    return conLabel(actualizado);
  }
}

function conLabel<T extends Parameters<typeof periodoLabel>[0]>(periodo: T) {
  return { ...periodo, periodo_label: periodoLabel(periodo) };
}
