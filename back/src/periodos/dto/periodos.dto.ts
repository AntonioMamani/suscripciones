import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';
import { TIPOS_DESCUENTO } from 'src/descuentos-plan/dto/descuentos-plan.dto';
import { IsFechaCalendario } from 'src/utils/fechas-suscripcion';

export const TIPOS_CARGO = ['MENSUAL', 'ANUAL', 'LICENCIA', 'SOPORTE'] as const;
export const ESTADOS_PERIODO = [
  'PENDIENTE',
  'PARCIAL',
  'PAGADO',
  'VENCIDO',
  'ANULADO',
] as const;

export class CrearPeriodoDto {
  @ApiProperty({
    description:
      'Qué suscripción: el id_plan_suscripcion que devolvió POST /planes-suscripcion',
    example: 3,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion!: number;

  @ApiProperty({
    description:
      'Según el plan. MENSUAL: solo MENSUAL. ANUAL: solo ANUAL. PERPETUO: LICENCIA (una sola vez) o SOPORTE',
    enum: TIPOS_CARGO,
    example: 'MENSUAL',
  })
  @IsIn(TIPOS_CARGO)
  tipo_cargo!: (typeof TIPOS_CARGO)[number];

  @ApiProperty({
    description: 'Primer día que cubre el cobro; el último lo calcula la API',
    example: '2026-12-01',
  })
  @IsFechaCalendario('fecha_inicio_periodo')
  fecha_inicio_periodo!: string;

  @ApiPropertyOptional({
    description:
      'Cuántos vehículos, almacenes, etc. se cobran si el plan es POR_UNIDAD. En precio fijo deja 1 o borra la línea',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad_unidades?: number;

  @ApiPropertyOptional({
    description:
      'Otro precio solo para este cobro. Si no lo envías, usa el acordado',
    example: 1000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_unitario?: number;

  @ApiPropertyOptional({
    description: 'Nota interna',
    example: 'Cobro de diciembre',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export class ListarPeriodosQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional({
    description: 'Para ver solo un sistema. Vacío = todos',
  })
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiPropertyOptional({
    description: 'Para ver solo una empresa: el ID que tiene en su sistema',
  })
  @IsOptional()
  @IsString()
  id_externo?: string;

  @ApiPropertyOptional({ description: 'Para ver solo los de una suscripción' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion?: number;

  @ApiPropertyOptional({
    description:
      'PENDIENTE: no pagó. PARCIAL: pagó una parte. PAGADO: completo. VENCIDO: pasó la fecha y debe. ANULADO: no cuenta. Vacío = todos menos los anulados',
    enum: ESTADOS_PERIODO,
  })
  @IsOptional()
  @IsIn(ESTADOS_PERIODO)
  estado?: string;

  @ApiPropertyOptional({
    description: 'Para ver solo un tipo de cobro',
    enum: TIPOS_CARGO,
  })
  @IsOptional()
  @IsIn(TIPOS_CARGO)
  tipo_cargo?: string;
}

export class DescuentoPeriodoDto {
  @ApiProperty({
    description: 'Por qué se rebaja; sale en el pre-recibo',
    example: 'Descuento por fidelidad',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  motivo!: string;

  @ApiPropertyOptional({
    description: 'PORCENTAJE: valor es un %. MONTO_FIJO: valor es dinero',
    enum: TIPOS_DESCUENTO,
    default: 'PORCENTAJE',
    example: 'PORCENTAJE',
  })
  @IsOptional()
  @IsIn(TIPOS_DESCUENTO)
  tipo_descuento?: (typeof TIPOS_DESCUENTO)[number];

  @ApiProperty({
    description:
      'Cuánto se descuenta: 10 es 10 % o 10 de dinero, según tipo_descuento',
    example: 10,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  valor!: number;
}
