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
  @ApiProperty({ example: 'LOGISTICA' })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({ description: 'ID de la empresa en su sistema', example: '15' })
  @IsNotEmpty()
  @IsString()
  id_externo!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_plan!: number;

  @ApiProperty({ example: '2026-12-10' })
  @IsFechaCalendario('fecha_inicio')
  fecha_inicio!: string;

  @ApiPropertyOptional({
    description: 'Si falta, se calcula con la duración del plan',
  })
  @IsOptional()
  @IsFechaCalendario('fecha_fin')
  fecha_fin?: string;

  @ApiPropertyOptional({ description: 'Si falta, se usa el precio del plan' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_final_acordado?: number;

  @ApiPropertyOptional({
    description: 'Solo PERPETUO: cada cuántos meses se cobra soporte',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  soporte_cada_meses?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_soporte?: number;

  @ApiPropertyOptional({ default: 'ACTIVO' })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(30)
  estado_plan?: string;

  @ApiPropertyOptional({
    description:
      'Límites propios de esta empresa. Si faltan, se copian los del plan',
  })
  @IsOptional()
  @IsObject()
  limites?: Record<string, number>;

  @ApiPropertyOptional({
    description: 'Extras de esta empresa; ganan a los del plan',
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
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id_externo?: string;
}
