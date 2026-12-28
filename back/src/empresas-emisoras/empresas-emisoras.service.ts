import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { exito, fallo } from 'src/utils/apiResponse';
import { GuardarEmpresaEmisoraDto } from './dto/guardar-empresa-emisora.dto';

@Injectable()
export class EmpresasEmisorasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Quien emite los recibos; null si todavía no se registró. */
  buscarActiva() {
    return this.prisma.client.empresas_emisoras.findFirst({
      where: { esta_activo: true },
      orderBy: { id_empresa_emisora: 'asc' },
    });
  }

  async obtener() {
    const activa = await this.buscarActiva();
    return activa
      ? exito('Empresa emisora obtenida exitosamente', activa)
      : fallo('No hay empresa emisora activa');
  }

  /** La crea la primera vez y después la actualiza. */
  async guardar(dto: GuardarEmpresaEmisoraDto, usuario: string) {
    const actual = await this.buscarActiva();
    const nombre = (dto.nombre ?? actual?.nombre ?? '').trim();
    const nit = (dto.nit ?? actual?.nit ?? '').trim();
    const direccion = (dto.direccion ?? actual?.direccion ?? '').trim();
    if (!nombre || !nit || !direccion)
      return fallo('nombre, nit y direccion son obligatorios');

    const datos = { ...dto, nombre, nit, direccion };
    const data = actual
      ? await this.prisma.client.empresas_emisoras.update({
          where: { id_empresa_emisora: actual.id_empresa_emisora },
          data: {
            ...datos,
            fecha_modificacion: new Date(),
            usuario_modificacion: usuario,
          },
        })
      : await this.prisma.client.empresas_emisoras.create({
          data: { ...datos, usuario_registro: usuario },
        });
    return exito('Empresa emisora guardada exitosamente', data);
  }
}
