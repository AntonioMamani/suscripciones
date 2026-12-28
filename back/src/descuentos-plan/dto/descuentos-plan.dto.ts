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
    description: 'Nombre de la promoción',
    example: 'Promo de lanzamiento',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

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

  @ApiPropertyOptional({
    description: 'A qué tipo de cobro se aplica',
    enum: APLICA_A,
    default: 'TODOS',
    example: 'TODOS',
  })
  @IsOptional()
  @IsIn(APLICA_A)
  aplica_a?: (typeof APLICA_A)[number];

  @ApiPropertyOptional({
    description: 'En cuántos cobros se aplica. 2 = los 2 próximos que se creen',
    default: 1,
    example: 2,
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
  @ApiPropertyOptional({
    description: 'Para ver solo las de una suscripción. Vacío = todas',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan_suscripcion?: number;
}
