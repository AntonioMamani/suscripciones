import { Injectable, NotFoundException } from '@nestjs/common';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import { validarCaracteristicas, validarRecursoCobro } from './caracteristicas';
import {
  ActualizarPlanDto,
  CrearPlanDto,
  ListarPlanesQueryDto,
} from './dto/planes.dto';

const DURACION: Record<string, number | null> = {
  MENSUAL: 1,
  ANUAL: 12,
  PERPETUO: null,
};

@Injectable()
export class PlanesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarPlanesQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where = { sistema: query.sistema, esta_activo: true };
    const [total, data] = await Promise.all([
      this.prisma.client.planes.count({ where }),
      this.prisma.client.planes.findMany({
        where,
        skip,
        take,
        orderBy: { id_plan: 'desc' },
      }),
    ]);
    return exito(
      'Planes obtenidos exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  async crear(dto: CrearPlanDto, usuario: string) {
    const sistema = await this.prisma.client.sistemas.findUnique({
      where: { codigo: dto.sistema },
    });
    if (!sistema) return fallo(`El sistema ${dto.sistema} no existe`);
    const error =
      validarRecursoCobro(
        dto.sistema,
        dto.modo_cobro ?? 'FIJO',
        dto.recurso_cobro,
      ) ?? validarCaracteristicas(dto.sistema, dto);
    if (error) return fallo(error);

    const data = await this.prisma.client.planes.create({
      data: {
        ...dto,
        duracion_meses: DURACION[dto.tipo_plan],
        usuario_registro: usuario,
      },
    });
    return exito('Plan registrado exitosamente', data);
  }

  /** Los límites nuevos valen para contratos nuevos: los vigentes guardan su propia copia. */
  async actualizar(id: number, dto: ActualizarPlanDto, usuario: string) {
    const actual = await this.exigir(id);
    const modo = dto.modo_cobro ?? actual.modo_cobro;
    // Al pasar a FIJO se limpia solo el recurso que tenía
    const recurso =
      dto.recurso_cobro !== undefined
        ? dto.recurso_cobro
        : modo === 'POR_UNIDAD'
          ? actual.recurso_cobro
          : null;
    const error =
      validarRecursoCobro(actual.sistema, modo, recurso) ??
      validarCaracteristicas(actual.sistema, dto);
    if (error) return fallo(error);

    const data = await this.prisma.client.planes.update({
      where: { id_plan: id },
      data: {
        ...dto,
        recurso_cobro: recurso,
        ...(dto.tipo_plan ? { duracion_meses: DURACION[dto.tipo_plan] } : {}),
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
    });
    return exito('Plan actualizado exitosamente', data);
  }

  /** Baja lógica: ya no se puede contratar; quienes lo tienen siguen igual. */
  async eliminar(id: number, usuario: string) {
    await this.exigir(id);
    const data = await this.prisma.client.planes.update({
      where: { id_plan: id },
      data: {
        esta_activo: false,
        fecha_eliminacion: new Date(),
        usuario_eliminacion: usuario,
      },
    });
    return exito(`Plan ${id} dado de baja exitosamente`, data);
  }

  private async exigir(id: number) {
    const plan = await this.prisma.client.planes.findFirst({
      where: { id_plan: id, esta_activo: true },
    });
    if (!plan) throw new NotFoundException(`Plan con ID ${id} no encontrado`);
    return plan;
  }
}
