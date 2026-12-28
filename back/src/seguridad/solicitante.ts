import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';

/** Quién llama: el administrador (cobra) o uno de los sistemas (solo ve lo suyo). */
export class Solicitante {
  tipo!: 'ADMIN' | 'SISTEMA';
  /** Código del sistema; null si es el administrador. */
  sistema!: string | null;
  /** Persona que hace la acción, para la auditoría. */
  usuario!: string;
}

export const ACCESO_SISTEMA = 'acceso_sistema';

/** Abre el endpoint a los sistemas. Sin esto solo entra el administrador. */
export const PermitirSistema = () => SetMetadata(ACCESO_SISTEMA, true);

export const Quien = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Solicitante =>
    ctx.switchToHttp().getRequest().solicitante,
);

/** Sistema sobre el que se puede trabajar: un sistema siempre queda limitado al suyo. */
export function limitarSistema(
  quien: Solicitante,
  pedido?: string,
): string | undefined {
  if (quien.tipo === 'ADMIN') return pedido;
  if (pedido && pedido !== quien.sistema) {
    throw new ForbiddenException('No puedes consultar datos de otro sistema');
  }
  return quien.sistema!;
}
