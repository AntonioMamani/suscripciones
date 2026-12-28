import { Injectable, NotFoundException } from '@nestjs/common';
import { bloquearCliente, combosActivosDe } from 'src/combos/combo-tx';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { EmpresasService } from 'src/empresas/empresas.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import {
  ActualizarClienteDto,
  CrearClienteDto,
  VincularEmpresaDto,
} from './dto/clientes.dto';

@Injectable()
export class ClientesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly empresas: EmpresasService,
  ) {}

  async listar(query: PaginacionQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where = { esta_activo: true };
    const [total, data] = await Promise.all([
      this.prisma.client.clientes.count({ where }),
      this.prisma.client.clientes.findMany({
        where,
        include: { empresas: true },
        orderBy: { id_cliente: 'desc' },
        skip,
        take,
      }),
    ]);
    return exito(
      'Clientes obtenidos exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  async crear(dto: CrearClienteDto, usuario: string) {
    const repetido = await this.buscarNit(dto.nit);
    if (repetido) return fallo(`El NIT ya es del cliente ${repetido.nombre}`);
    const data = await this.prisma.client.clientes.create({
      data: { ...dto, usuario_registro: usuario },
    });
    return exito('Cliente registrado exitosamente', data);
  }

  async actualizar(id: number, dto: ActualizarClienteDto, usuario: string) {
    await this.exigir(id);
    const repetido = await this.buscarNit(dto.nit);
    if (repetido && repetido.id_cliente !== id)
      return fallo(`El NIT ya es del cliente ${repetido.nombre}`);
    const data = await this.prisma.client.clientes.update({
      where: { id_cliente: id },
      data: {
        ...dto,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
    });
    return exito('Cliente actualizado exitosamente', data);
  }

  /** Indica que esa empresa, de cualquier sistema, es de este cliente. */
  async vincularEmpresa(id: number, dto: VincularEmpresaDto, usuario: string) {
    await this.exigir(id);
    const { id_empresa } = await this.empresas.exigir(
      dto.sistema,
      dto.id_externo,
    );
    return this.prisma.client.$transaction(async (tx) => {
      const empresa = await tx.empresas.findUniqueOrThrow({
        where: { id_empresa },
      });
      if (empresa.id_cliente && empresa.id_cliente !== id) {
        await bloquearCliente(tx, empresa.id_cliente);
        const contratos = await tx.planes_suscripcion.findMany({
          where: { id_empresa },
          select: { id_plan_suscripcion: true },
        });
        const [combo] = await combosActivosDe(
          tx,
          contratos.map((c) => c.id_plan_suscripcion),
        );
        if (combo)
          return fallo(
            `La empresa está en el combo activo ${combo.id_combo} de otro cliente; finalícelo primero`,
          );
      }
      const data = await tx.empresas.update({
        where: { id_empresa },
        data: {
          id_cliente: id,
          fecha_modificacion: new Date(),
          usuario_modificacion: usuario,
        },
      });
      return exito('Empresa vinculada al cliente exitosamente', data);
    });
  }

  private buscarNit(nit?: string) {
    return nit
      ? this.prisma.client.clientes.findFirst({
          where: { nit, esta_activo: true },
        })
      : null;
  }

  private async exigir(id: number) {
    const cliente = await this.prisma.client.clientes.findFirst({
      where: { id_cliente: id, esta_activo: true },
    });
    if (!cliente)
      throw new NotFoundException(`Cliente con ID ${id} no encontrado`);
  }
}
