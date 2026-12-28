import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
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

export const TIPOS_DESCUENTO = ['PORCENTAJE', 'MONTO_FIJO'] as const;
export const APLICA_A = [
  'MENSUAL',
  'ANUAL',
  'LICENCIA',
  'SOPORTE',
  'TODOS',
] as const;

export class CrearDescuentoPlanDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion!: number;

  @ApiProperty({ example: 'Promo de lanzamiento' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiPropertyOptional({ enum: TIPOS_DESCUENTO, default: 'PORCENTAJE' })
  @IsOptional()
  @IsIn(TIPOS_DESCUENTO)
  tipo_descuento?: (typeof TIPOS_DESCUENTO)[number];

  @ApiProperty({
    description: 'Porcentaje (hasta 100) o monto fijo',
    example: 10,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  valor!: number;

  @ApiPropertyOptional({ enum: APLICA_A, default: 'TODOS' })
  @IsOptional()
  @IsIn(APLICA_A)
  aplica_a?: (typeof APLICA_A)[number];

  @ApiPropertyOptional({
    description: 'A cuántos periodos se aplica',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limite_periodos?: number;
}

/** Una promoción no se muda de suscripción: se da de baja y se crea en la otra. */
export class ActualizarDescuentoPlanDto extends PartialType(
  OmitType(CrearDescuentoPlanDto, ['id_plan_suscripcion'] as const),
) {}

export class ListarDescuentosPlanQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion?: number;
}
