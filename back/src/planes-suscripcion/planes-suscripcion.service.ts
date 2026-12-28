import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { finalizarCombosDeSuscripcion } from 'src/combos/combo-tx';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { validarCaracteristicas } from 'src/planes/caracteristicas';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import {
  finDeDia,
  inicioDeDia,
  sumarMesesCorrido,
} from 'src/utils/fechas-suscripcion';
import {
  ActualizarPlanSuscripcionDto,
  ContratarPlanDto,
  ListarPlanesSuscripcionQueryDto,
} from './dto/planes-suscripcion.dto';

const RELACIONES = { plan: true, empresa: true } as const;

@Injectable()
export class PlanesSuscripcionService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarPlanesSuscripcionQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where = {
      esta_activo: true,
      empresa: { sistema: query.sistema, id_externo: query.id_externo },
    };
    const [total, data] = await Promise.all([
      this.prisma.client.planes_suscripcion.count({ where }),
      this.prisma.client.planes_suscripcion.findMany({
        where,
        include: RELACIONES,
        skip,
        take,
        orderBy: { id_plan_suscripcion: 'desc' },
      }),
    ]);
    return exito(
      'Suscripciones obtenidas exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  async contratar(dto: ContratarPlanDto, usuario: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const empresa = await tx.empresas.findUnique({
        where: {
          sistema_id_externo: {
            sistema: dto.sistema,
            id_externo: dto.id_externo,
          },
        },
      });
      if (!empresa || !empresa.esta_activo) {
        return fallo(
          `La empresa ${dto.id_externo} no está registrada en ${dto.sistema} o está inactiva`,
        );
      }
      const plan = await tx.planes.findFirst({
        where: { id_plan: dto.id_plan, esta_activo: true },
      });
      if (!plan) return fallo('El plan seleccionado no existe o está inactivo');
      if (plan.sistema !== empresa.sistema)
        return fallo('El plan y la empresa son de sistemas distintos');

      // Dos contratos a la vez para la misma empresa: el segundo espera y ve al primero.
      await tx.$queryRaw`SELECT id_empresa FROM empresas WHERE id_empresa = ${empresa.id_empresa} FOR UPDATE`;
      const vigente = await tx.planes_suscripcion.findFirst({
        where: { id_empresa: empresa.id_empresa, esta_activo: true },
      });
      if (vigente) {
        return fallo(
          `La empresa ya tiene un plan activo (ID ${vigente.id_plan_suscripcion}); cámbielo o délo de baja primero`,
        );
      }

      const fechas = this.resolverFechas(
        plan.duracion_meses,
        dto.fecha_inicio,
        dto.fecha_fin,
      );
      if ('error' in fechas) return fallo(fechas.error);
      const soporte = this.resolverSoporte(
        plan.tipo_plan,
        dto.soporte_cada_meses,
        dto.precio_soporte,
      );
      if ('error' in soporte) return fallo(soporte.error);
      const error = validarCaracteristicas(empresa.sistema, dto);
      if (error) return fallo(error);

      const data = await tx.planes_suscripcion.create({
        data: {
          id_empresa: empresa.id_empresa,
          id_plan: plan.id_plan,
          ...fechas,
          ...soporte,
          precio_final_acordado: dto.precio_final_acordado ?? plan.precio,
          estado_plan: dto.estado_plan ?? 'ACTIVO',
          limites: dto.limites ?? copiarJson(plan.limites),
          opciones: dto.opciones,
          usuario_registro: usuario,
        },
        include: RELACIONES,
      });
      return exito('Plan contratado exitosamente', data);
    });
  }

  async actualizar(
    id: number,
    dto: ActualizarPlanSuscripcionDto,
    usuario: string,
  ) {
    const actual = await this.exigir(id);
    let plan = actual.plan;
    const cambiaPlan =
      dto.id_plan !== undefined && dto.id_plan !== actual.id_plan;
    if (cambiaPlan) {
      const nuevo = await this.prisma.client.planes.findFirst({
        where: { id_plan: dto.id_plan, esta_activo: true },
      });
      if (!nuevo)
        return fallo('El plan seleccionado no existe o está inactivo');
      if (nuevo.sistema !== actual.empresa.sistema)
        return fallo('El plan y la empresa son de sistemas distintos');
      plan = nuevo;
    }

    const inicio = dto.fecha_inicio ?? actual.fecha_inicio;
    const cambiaInicio =
      inicioDeDia(inicio).getTime() !==
      inicioDeDia(actual.fecha_inicio).getTime();
    // La fecha de fin vigente se respeta (puede venir de periodos pagados) salvo que cambie el plan o el inicio.
    const fin =
      dto.fecha_fin ??
      (cambiaPlan || cambiaInicio
        ? undefined
        : (actual.fecha_fin ?? undefined));
    const fechas = this.resolverFechas(plan.duracion_meses, inicio, fin);
    if ('error' in fechas) return fallo(fechas.error);

    const soporte = this.resolverSoporte(
      plan.tipo_plan,
      dto.soporte_cada_meses ?? actual.soporte_cada_meses,
      dto.precio_soporte ??
        (actual.precio_soporte === null ? null : Number(actual.precio_soporte)),
    );
    if ('error' in soporte) return fallo(soporte.error);
    const error = validarCaracteristicas(actual.empresa.sistema, dto);
    if (error) return fallo(error);

    const data = await this.prisma.client.planes_suscripcion.update({
      where: { id_plan_suscripcion: id },
      data: {
        id_plan: plan.id_plan,
        ...fechas,
        ...soporte,
        // Igual que en logística: cambiar de plan no cambia solo el precio acordado.
        precio_final_acordado: dto.precio_final_acordado,
        estado_plan: dto.estado_plan,
        limites:
          dto.limites ??
          (cambiaPlan
            ? (copiarJson(plan.limites) ?? Prisma.DbNull)
            : undefined),
        opciones: dto.opciones,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
      include: RELACIONES,
    });
    return exito('Suscripción actualizada exitosamente', data);
  }

  /**
   * Baja lógica: deja de estar vigente, pero lo que ya debe se sigue pudiendo cobrar.
   * Si era parte de un combo, el combo finaliza y los otros sistemas pierden el descuento que les quedaba.
   */
  async eliminar(id: number, usuario: string) {
    const { empresa } = await this.exigir(id);
    return this.prisma.client.$transaction(async (tx) => {
      const combos = await finalizarCombosDeSuscripcion(
        tx,
        id,
        empresa.id_cliente,
        usuario,
      );
      const data = await tx.planes_suscripcion.update({
        where: { id_plan_suscripcion: id },
        data: {
          esta_activo: false,
          fecha_eliminacion: new Date(),
          usuario_eliminacion: usuario,
        },
      });
      const aviso = combos.length
        ? `; combo finalizado: ${combos.join(', ')}`
        : '';
      return exito(`Suscripción ${id} dada de baja exitosamente${aviso}`, data);
    });
  }

  private async exigir(id: number) {
    const suscripcion = await this.prisma.client.planes_suscripcion.findFirst({
      where: { id_plan_suscripcion: id, esta_activo: true },
      include: RELACIONES,
    });
    if (!suscripcion)
      throw new NotFoundException(`Suscripción con ID ${id} no encontrada`);
    return suscripcion;
  }

  /** Sin duración (PERPETUO) no hay fecha de fin. */
  private resolverFechas(
    meses: number | null,
    inicio: Date | string,
    fin?: Date | string,
  ): { fecha_inicio: Date; fecha_fin: Date | null } | { error: string } {
    const fecha_inicio = inicioDeDia(inicio);
    if (!meses) return { fecha_inicio, fecha_fin: null };
    const fecha_fin = finDeDia(fin ?? sumarMesesCorrido(fecha_inicio, meses));
    if (fecha_fin < fecha_inicio)
      return { error: 'La fecha_fin no puede ser anterior a fecha_inicio' };
    return { fecha_inicio, fecha_fin };
  }

  private resolverSoporte(
    tipoPlan: string,
    cadaMeses?: number | null,
    precio?: number | null,
  ):
    | { soporte_cada_meses: number | null; precio_soporte: number | null }
    | { error: string } {
    const sinSoporte = { soporte_cada_meses: null, precio_soporte: null };
    if (tipoPlan !== 'PERPETUO') return sinSoporte;
    if (cadaMeses == null) {
      return precio
        ? {
            error:
              'Debe indicar soporte_cada_meses cuando configura precio_soporte',
          }
        : sinSoporte;
    }
    if (precio == null)
      return {
        error:
          'Debe indicar precio_soporte cuando configura soporte_cada_meses',
      };
    return { soporte_cada_meses: cadaMeses, precio_soporte: precio };
  }
}

function copiarJson(
  valor: Prisma.JsonValue,
): Prisma.InputJsonValue | undefined {
  return valor === null ? undefined : (valor as Prisma.InputJsonValue);
}
