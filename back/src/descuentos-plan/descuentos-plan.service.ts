import { Injectable, NotFoundException } from '@nestjs/common';
import { validarValorDescuento } from 'src/cobros/calculos';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import {
  ActualizarDescuentoPlanDto,
  CrearDescuentoPlanDto,
  ListarDescuentosPlanQueryDto,
} from './dto/descuentos-plan.dto';

const CON_USOS = {
  _count: { select: { descuentos_periodos: { where: { esta_activo: true } } } },
} as const;

@Injectable()
export class DescuentosPlanService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarDescuentosPlanQueryDto) {
    const filas = await this.prisma.client.descuentos_plan.findMany({
      where: {
        esta_activo: true,
        id_plan_suscripcion: query.id_plan_suscripcion,
      },
      include: CON_USOS,
      orderBy: { id_descuento_plan: 'desc' },
    });
    return exito('Promociones obtenidas exitosamente', filas.map(conCupo));
  }

  async crear(dto: CrearDescuentoPlanDto, usuario: string) {
    const suscripcion = await this.prisma.client.planes_suscripcion.findFirst({
      where: {
        id_plan_suscripcion: dto.id_plan_suscripcion,
        esta_activo: true,
      },
    });
    if (!suscripcion)
      return fallo(
        `La suscripción ${dto.id_plan_suscripcion} no existe o está inactiva`,
      );
    const nombre = dto.nombre.trim();
    if (!nombre) return fallo('El nombre de la promoción no puede estar vacío');
    const error = validarValorDescuento(
      dto.tipo_descuento ?? 'PORCENTAJE',
      dto.valor,
    );
    if (error) return fallo(error);

    const data = await this.prisma.client.descuentos_plan.create({
      data: { ...dto, nombre, usuario_registro: usuario },
      include: CON_USOS,
    });
    return exito('Promoción registrada exitosamente', conCupo(data));
  }

  async actualizar(
    id: number,
    dto: ActualizarDescuentoPlanDto,
    usuario: string,
  ) {
    const actual = await this.exigir(id);
    const nombre = dto.nombre?.trim();
    if (nombre === '')
      return fallo('El nombre de la promoción no puede estar vacío');
    const error = validarValorDescuento(
      dto.tipo_descuento ?? actual.tipo_descuento,
      dto.valor ?? Number(actual.valor),
    );
    if (error) return fallo(error);
    const aplicados = actual._count.descuentos_periodos;
    if (dto.limite_periodos !== undefined && dto.limite_periodos < aplicados) {
      return fallo(
        `limite_periodos no puede ser menor a los periodos ya aplicados (${aplicados})`,
      );
    }

    const data = await this.prisma.client.descuentos_plan.update({
      where: { id_descuento_plan: id },
      data: {
        ...dto,
        nombre,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
      include: CON_USOS,
    });
    return exito('Promoción actualizada exitosamente', conCupo(data));
  }

  async eliminar(id: number, usuario: string) {
    const promo = await this.exigir(id);
    if (promo.id_combo)
      return fallo(
        `La promoción es parte del combo ${promo.id_combo}: finalice el combo`,
      );
    const data = await this.prisma.client.descuentos_plan.update({
      where: { id_descuento_plan: id },
      data: {
        esta_activo: false,
        fecha_eliminacion: new Date(),
        usuario_eliminacion: usuario,
      },
    });
    return exito(`Promoción ${id} dada de baja exitosamente`, data);
  }

  private async exigir(id: number) {
    const promo = await this.prisma.client.descuentos_plan.findFirst({
      where: { id_descuento_plan: id, esta_activo: true },
      include: CON_USOS,
    });
    if (!promo)
      throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
    return promo;
  }
}

function conCupo<
  T extends {
    limite_periodos: number;
    _count: { descuentos_periodos: number };
  },
>(fila: T) {
  const { _count, ...promo } = fila;
  const periodos_aplicados = _count.descuentos_periodos;
  const periodos_restantes = Math.max(
    0,
    promo.limite_periodos - periodos_aplicados,
  );
  return {
    ...promo,
    periodos_aplicados,
    periodos_restantes,
    agotado: periodos_restantes === 0,
  };
}
