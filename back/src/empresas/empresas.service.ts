import { Injectable, NotFoundException } from '@nestjs/common';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import { GuardarEmpresaDto, ListarEmpresasQueryDto } from './dto/empresas.dto';

@Injectable()
export class EmpresasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarEmpresasQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where = {
      sistema: query.sistema,
      id_externo: query.id_externo,
      esta_activo: true,
    };
    const [total, data] = await Promise.all([
      this.prisma.client.empresas.count({ where }),
      this.prisma.client.empresas.findMany({
        where,
        skip,
        take,
        orderBy: { id_empresa: 'desc' },
      }),
    ]);
    return exito(
      'Empresas obtenidas exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  /** Registra la empresa o actualiza sus datos si ya existe: se puede repetir sin duplicar. */
  async guardar(
    sistema: string | undefined,
    dto: GuardarEmpresaDto,
    usuario: string,
  ) {
    if (!sistema) return fallo('Debe indicar el sistema de la empresa');
    const registrado = await this.prisma.client.sistemas.findUnique({
      where: { codigo: sistema },
    });
    if (!registrado) return fallo(`El sistema ${sistema} no existe`);

    const { sistema: _sistema, id_externo, ...datos } = dto;
    const data = await this.prisma.client.empresas.upsert({
      where: { sistema_id_externo: { sistema, id_externo } },
      create: { ...datos, sistema, id_externo, usuario_registro: usuario },
      update: {
        ...datos,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
    });
    return exito('Empresa guardada exitosamente', data);
  }

  /** Ubica una empresa por su sistema y el ID que tiene allá. */
  async exigir(sistema: string | undefined, id_externo: string) {
    const empresa = sistema
      ? await this.prisma.client.empresas.findUnique({
          where: { sistema_id_externo: { sistema, id_externo } },
        })
      : null;
    if (!empresa)
      throw new NotFoundException(
        `Empresa ${id_externo} no encontrada en ${sistema ?? '(sin sistema)'}`,
      );
    return empresa;
  }
}
