import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { generarClave } from 'src/seguridad/clave';
import { exito, fallo } from 'src/utils/apiResponse';
import { ActualizarSistemaDto, CrearSistemaDto } from './dto/sistemas.dto';

/** Campos visibles: la huella de la clave nunca sale de la base. */
const VISIBLE = {
  codigo: true,
  nombre: true,
  url_api: true,
  esta_activo: true,
  fecha_registro: true,
} as const;

@Injectable()
export class SistemasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar() {
    const data = await this.prisma.client.sistemas.findMany({
      select: VISIBLE,
      orderBy: { codigo: 'asc' },
    });
    return exito('Sistemas obtenidos exitosamente', data);
  }

  async crear(dto: CrearSistemaDto, usuario: string) {
    const existe = await this.prisma.client.sistemas.findUnique({
      where: { codigo: dto.codigo },
    });
    if (existe) return fallo(`El sistema ${dto.codigo} ya existe`);
    const data = await this.prisma.client.sistemas.create({
      data: { ...dto, usuario_registro: usuario },
      select: VISIBLE,
    });
    return exito('Sistema registrado exitosamente', data);
  }

  async actualizar(codigo: string, dto: ActualizarSistemaDto, usuario: string) {
    await this.exigir(codigo);
    const data = await this.prisma.client.sistemas.update({
      where: { codigo },
      data: {
        ...dto,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
      select: VISIBLE,
    });
    return exito('Sistema actualizado exitosamente', data);
  }

  /** Genera una clave nueva y anula la anterior. Se muestra esta única vez. */
  async renovarClave(codigo: string, usuario: string) {
    await this.exigir(codigo);
    const { clave, huella } = generarClave();
    await this.prisma.client.sistemas.update({
      where: { codigo },
      data: {
        api_key_hash: huella,
        fecha_modificacion: new Date(),
        usuario_modificacion: usuario,
      },
    });
    return exito('Clave generada: guárdala ahora, no se vuelve a mostrar', {
      codigo,
      clave,
    });
  }

  private async exigir(codigo: string) {
    const sistema = await this.prisma.client.sistemas.findUnique({
      where: { codigo },
      select: { codigo: true },
    });
    if (!sistema)
      throw new NotFoundException(`Sistema ${codigo} no encontrado`);
  }
}
