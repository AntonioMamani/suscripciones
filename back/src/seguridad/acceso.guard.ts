import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from 'src/prisma/prisma.service';
import { claveCoincide } from './clave';
import { ACCESO_SISTEMA, Solicitante } from './solicitante';

/**
 * Protege TODOS los endpoints (se registra global en AppModule): lo que no se marca con
 * @PermitirSistema() queda solo para el administrador.
 *
 * Cabeceras: `x-api-key` siempre; `x-sistema` si llama un sistema; `x-usuario` para saber quién
 * hizo la acción (obligatoria al escribir).
 *
 * Solo la usan otros backs. La clave nunca debe llegar al navegador.
 */
@Injectable()
export class AccesoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const clave = this.cabecera(req, 'x-api-key');
    if (!clave) throw new UnauthorizedException('Falta la clave de acceso');

    const sistema = this.cabecera(req, 'x-sistema');
    if (sistema) {
      const registrado = await this.prisma.client.sistemas.findFirst({
        where: { codigo: sistema, esta_activo: true },
        select: { api_key_hash: true },
      });
      if (!claveCoincide(clave, registrado?.api_key_hash)) {
        throw new UnauthorizedException('Clave de acceso inválida');
      }
      const permitido = this.reflector.getAllAndOverride<boolean>(
        ACCESO_SISTEMA,
        [context.getHandler(), context.getClass()],
      );
      if (!permitido) throw new ForbiddenException('Acceso denegado');
    } else if (!claveCoincide(clave, process.env.ADMIN_API_KEY_HASH)) {
      throw new UnauthorizedException('Clave de acceso inválida');
    }

    const usuario = this.cabecera(req, 'x-usuario');
    if (!usuario && req.method !== 'GET') {
      throw new BadRequestException('Falta la cabecera x-usuario');
    }
    const solicitante: Solicitante = {
      tipo: sistema ? 'SISTEMA' : 'ADMIN',
      sistema: sistema || null,
      usuario: (usuario || sistema || 'admin').slice(0, 150),
    };
    req.solicitante = solicitante;
    return true;
  }

  private cabecera(req: any, nombre: string): string {
    const valor = req.headers?.[nombre];
    return typeof valor === 'string' ? valor.trim() : '';
  }
}
