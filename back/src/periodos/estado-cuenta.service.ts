import { Injectable } from '@nestjs/common';
import { periodoLabel, r2 } from 'src/cobros/calculos';
import { REGLAS_NEGOCIO } from 'src/cobros/reglas-negocio';
import { EmpresasService } from 'src/empresas/empresas.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito } from 'src/utils/apiResponse';
import { inicioDeDia } from 'src/utils/fechas-suscripcion';

const MS_POR_DIA = 86_400_000;

@Injectable()
export class EstadoCuentaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly empresas: EmpresasService,
  ) {}

  /** Lo que cada sistema consulta: si la empresa está al día y qué incluye su plan. */
  async consultar(sistema: string | undefined, id_externo: string) {
    const { id_empresa } = await this.empresas.exigir(sistema, id_externo);
    const hoy = inicioDeDia(new Date());
    const [suscripcion, pendientes] = await Promise.all([
      this.prisma.client.planes_suscripcion.findFirst({
        where: { id_empresa, esta_activo: true },
        include: { plan: true },
        orderBy: { id_plan_suscripcion: 'desc' },
      }),
      this.prisma.client.periodos.findMany({
        where: {
          esta_activo: true,
          saldo_pendiente: { gt: 0 },
          estado: { in: ['PENDIENTE', 'PARCIAL', 'VENCIDO'] },
          plan_suscripcion: { id_empresa },
        },
        orderBy: [
          { fecha_vencimiento: 'asc' },
          { fecha_inicio_periodo: 'asc' },
        ],
      }),
    ]);

    // Se compara la fecha y no el estado guardado: así vale aunque la tarea diaria no haya corrido.
    const estaVencido = (p: (typeof pendientes)[number]) =>
      !!p.fecha_vencimiento && inicioDeDia(p.fecha_vencimiento) < hoy;
    const vencidos = pendientes.filter(estaVencido);
    const proximo = pendientes.find(
      (p) => p.fecha_vencimiento && !estaVencido(p),
    );
    const sumar = (lista: typeof pendientes) =>
      r2(lista.reduce((acc, p) => acc + Number(p.saldo_pendiente), 0));
    const dias = (desde: Date, hasta: Date) =>
      Math.round(
        (inicioDeDia(hasta).getTime() - inicioDeDia(desde).getTime()) /
          MS_POR_DIA,
      );

    const nivel = vencidos.length
      ? 'EN_MORA'
      : pendientes.length
        ? 'POR_VENCER'
        : 'AL_DIA';
    const mensajes = {
      EN_MORA: 'Empresa con suscripción en mora',
      POR_VENCER: 'Empresa con saldo pendiente por vencer',
      AL_DIA: 'Suscripción al día',
    };

    return exito(mensajes[nivel], {
      nivel,
      mostrar_banner: nivel !== 'AL_DIA',
      bloquear: REGLAS_NEGOCIO.bloquearPorMora && nivel === 'EN_MORA',
      moneda: pendientes[0]?.moneda ?? suscripcion?.plan.moneda ?? 'BOB',
      saldo_pendiente_total: sumar(pendientes),
      monto_vencido: sumar(vencidos),
      cantidad_vencidos: vencidos.length,
      dias_mora: vencidos.length
        ? dias(vencidos[0].fecha_vencimiento!, hoy)
        : 0,
      proximo_vencimiento: proximo
        ? {
            id: proximo.id_periodo,
            periodo_label: periodoLabel(proximo),
            fecha_vencimiento: proximo.fecha_vencimiento,
            saldo_pendiente: Number(proximo.saldo_pendiente),
            dias_para_vencer: dias(hoy, proximo.fecha_vencimiento!),
          }
        : null,
      periodos_pendientes: pendientes.map((p) => ({
        id_periodo: p.id_periodo,
        tipo_cargo: p.tipo_cargo,
        periodo_label: periodoLabel(p),
        fecha_vencimiento: p.fecha_vencimiento,
        total_periodo: p.total_periodo,
        monto_pagado_acumulado: p.monto_pagado_acumulado,
        saldo_pendiente: p.saldo_pendiente,
        estado: estaVencido(p) ? 'VENCIDO' : p.estado,
        moneda: p.moneda,
      })),
      suscripcion: suscripcion && {
        id_plan_suscripcion: suscripcion.id_plan_suscripcion,
        nombre_plan: suscripcion.plan.nombre_plan,
        tipo_plan: suscripcion.plan.tipo_plan,
        estado_plan: suscripcion.estado_plan,
        fecha_inicio: suscripcion.fecha_inicio,
        fecha_fin: suscripcion.fecha_fin,
        // Lo que no figura en limites no tiene límite; lo que no figura en opciones está apagado.
        limites: suscripcion.limites ?? {},
        opciones: {
          ...(suscripcion.plan.opciones as object),
          ...(suscripcion.opciones as object),
        },
      },
    });
  }
}
