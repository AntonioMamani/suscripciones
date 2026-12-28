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
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion!: number;

  @ApiProperty({ enum: TIPOS_CARGO })
  @IsIn(TIPOS_CARGO)
  tipo_cargo!: (typeof TIPOS_CARGO)[number];

  @ApiProperty({ example: '2026-12-10' })
  @IsFechaCalendario('fecha_inicio_periodo')
  fecha_inicio_periodo!: string;

  @ApiPropertyOptional({
    description:
      'Vehículos o almacenes a cobrar. Obligatorio si el plan cobra POR_UNIDAD (MENSUAL/ANUAL)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad_unidades?: number;

  @ApiPropertyOptional({
    description: 'Reemplaza el precio acordado solo en este periodo',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_unitario?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export class ListarPeriodosQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiPropertyOptional({ description: 'ID de la empresa en su sistema' })
  @IsOptional()
  @IsString()
  id_externo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion?: number;

  @ApiPropertyOptional({
    enum: ESTADOS_PERIODO,
    description: 'Sin estado se excluyen los ANULADO',
  })
  @IsOptional()
  @IsIn(ESTADOS_PERIODO)
  estado?: string;

  @ApiPropertyOptional({ enum: TIPOS_CARGO })
  @IsOptional()
  @IsIn(TIPOS_CARGO)
  tipo_cargo?: string;
}

export class DescuentoPeriodoDto {
  @ApiProperty({ example: 'Descuento por fidelidad' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  motivo!: string;

  @ApiPropertyOptional({ enum: TIPOS_DESCUENTO, default: 'PORCENTAJE' })
  @IsOptional()
  @IsIn(TIPOS_DESCUENTO)
  tipo_descuento?: (typeof TIPOS_DESCUENTO)[number];

  @ApiProperty({ example: 10 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  valor!: number;
}
