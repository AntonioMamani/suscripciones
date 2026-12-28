import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';
import { IsFechaCalendario } from 'src/utils/fechas-suscripcion';

export class ContratarPlanDto {
  @ApiProperty({
    description:
      'Código del sistema, en mayúsculas: LOGISTICA, PLANNER... Se ven en GET /sistemas',
    example: 'LOGISTICA',
  })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({
    description:
      'ID que la empresa tiene dentro de su sistema, como texto. Debe estar registrada con POST /empresas',
    example: 'prueba-1',
  })
  @IsNotEmpty()
  @IsString()
  id_externo!: string;

  @ApiProperty({
    description:
      'Qué plan contrata. Se ve en GET /planes y debe ser del mismo sistema',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan!: number;

  @ApiProperty({ description: 'Desde cuándo vale', example: '2026-12-01' })
  @IsFechaCalendario('fecha_inicio')
  fecha_inicio!: string;

  @ApiPropertyOptional({
    description:
      'Hasta cuándo vale. Si no la envías, se calcula con la duración del plan. En PERPETUO se ignora',
    example: '2027-01-01',
  })
  @IsOptional()
  @IsFechaCalendario('fecha_fin')
  fecha_fin?: string;

  @ApiPropertyOptional({
    description:
      'Precio especial para esta empresa. Si no lo envías, queda el del plan',
    example: 850,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_final_acordado?: number;

  @ApiPropertyOptional({
    description:
      'Solo PERPETUO: cada cuántos meses se cobra soporte. Va junto con precio_soporte',
    example: 6,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  soporte_cada_meses?: number;

  @ApiPropertyOptional({
    description:
      'Solo PERPETUO: cuánto cuesta cada soporte. Va junto con soporte_cada_meses',
    example: 300,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_soporte?: number;

  @ApiPropertyOptional({
    description:
      'Etiqueta informativa: no bloquea ni da de baja. Para cancelar usa DELETE /planes-suscripcion/{id}',
    default: 'ACTIVO',
    example: 'ACTIVO',
  })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(30)
  estado_plan?: string;

  @ApiPropertyOptional({
    description:
      'Límites propios de esta empresa: reemplazan a todos los del plan. Si no los envías, se copian los del plan',
    example: { vehiculos: 50 },
  })
  @IsOptional()
  @IsObject()
  limites?: Record<string, number>;

  @ApiPropertyOptional({
    description:
      'Funciones propias de esta empresa. Se suman a las del plan y, si se repiten, ganan estas',
    example: { gps_activado: true },
  })
  @IsOptional()
  @IsObject()
  opciones?: Record<string, boolean>;
}

export class ActualizarPlanSuscripcionDto extends PartialType(
  OmitType(ContratarPlanDto, ['sistema', 'id_externo'] as const),
) {}

export class ListarPlanesSuscripcionQueryDto extends PaginacionQueryDto {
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
}
