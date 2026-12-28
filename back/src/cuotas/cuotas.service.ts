import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { estadoSegunSaldo, periodoLabel, r2 } from 'src/cobros/calculos';
import {
  actualizarFechaFin,
  anularRecibos,
  bloquearPorPeriodo,
  calcularFechaFinCobertura,
} from 'src/cobros/suscripcion-tx';
import { EmpresasEmisorasService } from 'src/empresas-emisoras/empresas-emisoras.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { RecibosService } from 'src/recibos/recibos.service';
import { exito, fallo } from 'src/utils/apiResponse';
import { inicioDeDia } from 'src/utils/fechas-suscripcion';
import { RegistrarCuotaDto } from './dto/cuotas.dto';

const CON_COBERTURA = ['MENSUAL', 'ANUAL'];

@Injectable()
export class CuotasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emisoras: EmpresasEmisorasService,
    private readonly recibos: RecibosService,
  ) {}

  /** Registra el pago, emite su recibo y, si el periodo queda pagado, extiende la suscripción. */
  async registrar(idPeriodo: number, dto: RegistrarCuotaDto, usuario: string) {
    const fechaPago = inicioDeDia(dto.fecha_pago);
    if (fechaPago > inicioDeDia(new Date()))
      return fallo('La fecha de pago no puede ser posterior a hoy');
    const emisora = await this.emisoras.buscarActiva();
    if (!emisora) return fallo('No hay empresa emisora activa');

    return this.prisma.client.$transaction(async (tx) => {
      const periodo = await this.bloquearPeriodo(tx, idPeriodo);
      if (periodo.estado === 'PAGADO')
        return fallo('No se puede registrar una cuota en un periodo PAGADO');

      const monto = r2(dto.monto_pagado);
      const saldo = Number(periodo.saldo_pendiente);
      if (monto > saldo)
        return fallo(
          `El monto pagado (${monto}) supera el saldo pendiente (${saldo})`,
        );
      if (periodo.tipo_cargo === 'MENSUAL' && monto !== saldo) {
        return fallo(
          `Los periodos MENSUAL solo admiten 1 cuota por el 100% del saldo pendiente (${saldo})`,
        );
      }

      const actualizado = await this.guardarPagado(
        tx,
        periodo,
        r2(Number(periodo.monto_pagado_acumulado) + monto),
        usuario,
      );
      const nro_cuota = periodo.cuotas.length + 1;
      const cuota = await tx.cuotas.create({
        data: {
          id_periodo: idPeriodo,
          nro_cuota,
          fecha_pago: fechaPago,
          metodo_pago: dto.metodo_pago,
          monto_pagado: monto,
          saldo_pendiente_resultante: actualizado.saldo_pendiente,
          nro_comprobante_pago: dto.nro_comprobante_pago?.trim() || null,
          observaciones: dto.observaciones?.trim() || null,
          usuario_registro: usuario,
        },
      });

      const s = periodo.plan_suscripcion;
      const label = periodoLabel(periodo);
      const recibo = await this.recibos.emitirReciboCuota(
        tx,
        {
          id_empresa_emisora: emisora.id_empresa_emisora,
          id_periodo: idPeriodo,
          id_cuota: cuota.id_cuota,
          monto,
          moneda: periodo.moneda,
          descripcion: `Cuota #${nro_cuota} — ${periodo.tipo_cargo} — ${s.plan.nombre_plan} (${label})`,
        },
        usuario,
      );

      if (
        actualizado.estado === 'PAGADO' &&
        CON_COBERTURA.includes(periodo.tipo_cargo)
      ) {
        // Pagar solo extiende: nunca acorta una fecha de fin puesta a mano.
        const cobertura = await calcularFechaFinCobertura(tx, s);
        if (cobertura && (!s.fecha_fin || cobertura > s.fecha_fin)) {
          await actualizarFechaFin(
            tx,
            s.id_plan_suscripcion,
            cobertura,
            usuario,
          );
        }
      }

      return exito(
        `Cuota #${nro_cuota} registrada y recibo ${recibo.nro_recibo} emitido exitosamente`,
        {
          cuota,
          recibo,
          periodo: { ...actualizado, periodo_label: label },
        },
      );
    });
  }

  /** Solo se anula la última, para que los saldos de las anteriores sigan siendo ciertos. */
  async anularUltima(idPeriodo: number, idCuota: number, usuario: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const periodo = await this.bloquearPeriodo(tx, idPeriodo);
      const cuota = periodo.cuotas.find((c) => c.id_cuota === idCuota);
      if (!cuota)
        throw new NotFoundException(
          `Cuota con ID ${idCuota} no encontrada en el periodo ${idPeriodo}`,
        );
      const ultima = periodo.cuotas[0];
      if (ultima.id_cuota !== idCuota) {
        return fallo(
          `Solo se puede anular la última cuota activa del periodo (cuota #${ultima.nro_cuota}, ID ${ultima.id_cuota})`,
        );
      }

      const anulada = await tx.cuotas.update({
        where: { id_cuota: idCuota },
        data: {
          esta_activo: false,
          fecha_eliminacion: new Date(),
          usuario_eliminacion: usuario,
        },
      });
      await anularRecibos(tx, { id_cuota: idCuota }, usuario);
      const actualizado = await this.guardarPagado(
        tx,
        periodo,
        r2(
          Math.max(
            0,
            Number(periodo.monto_pagado_acumulado) - Number(cuota.monto_pagado),
          ),
        ),
        usuario,
      );

      if (
        periodo.estado === 'PAGADO' &&
        CON_COBERTURA.includes(periodo.tipo_cargo)
      ) {
        const s = periodo.plan_suscripcion;
        const cobertura = await calcularFechaFinCobertura(tx, s);
        if (cobertura)
          await actualizarFechaFin(
            tx,
            s.id_plan_suscripcion,
            cobertura,
            usuario,
          );
      }

      return exito(`Cuota #${cuota.nro_cuota} anulada exitosamente`, {
        cuota: anulada,
        periodo: { ...actualizado, periodo_label: periodoLabel(periodo) },
      });
    });
  }

  /** Cuotas activas de la última a la primera. */
  private async bloquearPeriodo(tx: Prisma.TransactionClient, id: number) {
    await bloquearPorPeriodo(tx, id);
    const periodo = await tx.periodos.findFirst({
      where: { id_periodo: id, esta_activo: true },
      include: {
        plan_suscripcion: { include: { plan: true } },
        cuotas: {
          where: { esta_activo: true },
          orderBy: { nro_cuota: 'desc' },
        },
      },
    });
    if (!periodo)
      throw new NotFoundException(`Periodo con ID ${id} no encontrado`);
    return periodo;
  }

  private guardarPagado(
    tx: Prisma.TransactionClient,
    periodo: {
      id_periodo: number;
      total_periodo: Prisma.Decimal;
      fecha_vencimiento: Date | null;
    },
    pagado: number,
    usuario: string,
  ) {
    const saldo = r2(Math.max(0, Number(periodo.total_periodo) - pagado));
    return tx.periodos.update({
      where: { id_periodo: periodo.id_periodo },
      data: {
        monto_pagado_acumulado: pagado,
        saldo_pendiente: saldo,
        estado: estadoSegunSaldo(
          saldo,
          pagado,
          periodo.fecha_vencimiento,
          inicioDeDia(new Date()),
        ),
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
    });
  }
}
