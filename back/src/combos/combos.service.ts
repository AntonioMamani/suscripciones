import { Injectable, NotFoundException } from '@nestjs/common';
import { validarValorDescuento } from 'src/cobros/calculos';
import {
  construirMeta,
  resolverPagina,
} from 'src/common/pagination/paginacion';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import {
  bloquearCliente,
  bloquearSuscripciones,
  combosActivosDe,
  finalizarCombo,
} from './combo-tx';
import { CrearComboDto, ListarCombosQueryDto } from './dto/combos.dto';

@Injectable()
export class CombosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: ListarCombosQueryDto) {
    const { page, limit, skip, take } = resolverPagina(query);
    const where = { id_cliente: query.id_cliente, estado: query.estado };
    const [total, data] = await Promise.all([
      this.prisma.client.combos.count({ where }),
      this.prisma.client.combos.findMany({
        where,
        include: { descuentos: true },
        orderBy: { id_combo: 'desc' },
        skip,
        take,
      }),
    ]);
    return exito(
      'Combos obtenidos exitosamente',
      data,
      construirMeta(total, page, limit),
    );
  }

  async crear(dto: CrearComboDto, usuario: string) {
    const nombre = dto.nombre.trim();
    if (!nombre) return fallo('El nombre del combo no puede estar vacío');
    for (const d of dto.detalles) {
      const error = validarValorDescuento(
        d.tipo_descuento ?? 'PORCENTAJE',
        d.valor,
      );
      if (error) return fallo(error);
    }
    const ids = dto.detalles.map((d) => d.id_plan_suscripcion);

    return this.prisma.client.$transaction(async (tx) => {
      await bloquearCliente(tx, dto.id_cliente);
      const cliente = await tx.clientes.findFirst({
        where: { id_cliente: dto.id_cliente, esta_activo: true },
      });
      if (!cliente)
        return fallo(`El cliente ${dto.id_cliente} no existe o está inactivo`);

      await bloquearSuscripciones(tx, ids);
      const suscripciones = await tx.planes_suscripcion.findMany({
        where: { id_plan_suscripcion: { in: ids }, esta_activo: true },
        include: { empresa: true },
      });
      for (const id of ids) {
        const s = suscripciones.find((x) => x.id_plan_suscripcion === id);
        if (!s) return fallo(`La suscripción ${id} no existe o está inactiva`);
        if (s.empresa.id_cliente !== dto.id_cliente)
          return fallo(
            `La suscripción ${id} no es del cliente ${cliente.nombre}`,
          );
      }
      const sistemas = new Set(suscripciones.map((s) => s.empresa.sistema));
      if (sistemas.size !== ids.length)
        return fallo(
          'Cada suscripción del combo debe ser de un sistema distinto',
        );
      const [otro] = await combosActivosDe(tx, ids);
      if (otro)
        return fallo(
          `Una de las suscripciones ya está en el combo activo ${otro.id_combo} (${otro.nombre})`,
        );

      const combo = await tx.combos.create({
        data: {
          id_cliente: dto.id_cliente,
          nombre,
          usuario_registro: usuario,
          descuentos: {
            create: dto.detalles.map((d) => ({
              ...d,
              nombre,
              usuario_registro: usuario,
            })),
          },
        },
        include: { descuentos: true },
      });
      return exito('Combo registrado exitosamente', combo);
    });
  }

  async finalizar(id: number, motivo: string | undefined, usuario: string) {
    const existe = await this.prisma.client.combos.findUnique({
      where: { id_combo: id },
    });
    if (!existe)
      throw new NotFoundException(`Combo con ID ${id} no encontrado`);
    return this.prisma.client.$transaction(async (tx) => {
      await bloquearCliente(tx, existe.id_cliente);
      const combo = await tx.combos.findFirst({
        where: { id_combo: id, estado: 'ACTIVO' },
        include: { descuentos: true },
      });
      if (!combo) return fallo('El combo ya está finalizado');
      const data = await finalizarCombo(
        tx,
        combo,
        motivo?.trim() || 'Finalizado por el administrador',
        usuario,
      );
      return exito('Combo finalizado exitosamente', data);
    });
  }
}
