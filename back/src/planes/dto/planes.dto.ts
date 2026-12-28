import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';

export const TIPOS_PLAN = ['MENSUAL', 'ANUAL', 'PERPETUO'] as const;
export const MODOS_COBRO = ['FIJO', 'POR_UNIDAD'] as const;

export class CrearPlanDto {
  @ApiProperty({ example: 'LOGISTICA' })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({ example: 'ORO' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  nombre_plan!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiProperty({ enum: TIPOS_PLAN })
  @IsIn(TIPOS_PLAN)
  tipo_plan!: (typeof TIPOS_PLAN)[number];

  @ApiProperty({
    description:
      'Precio del periodo; por cada unidad si modo_cobro es POR_UNIDAD',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio!: number;

  @ApiPropertyOptional({ default: 'BOB' })
  @IsOptional()
  @IsString()
  @MaxLength(3)
  moneda?: string;

  @ApiPropertyOptional({ enum: MODOS_COBRO, default: 'FIJO' })
  @IsOptional()
  @IsIn(MODOS_COBRO)
  modo_cobro?: (typeof MODOS_COBRO)[number];

  @ApiPropertyOptional({
    description: 'vehiculos (LOGISTICA) o almacenes (INVENTARIO)',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  recurso_cobro?: string | null;

  @ApiPropertyOptional({ example: { almacenes: 3, productos: 500 } })
  @IsOptional()
  @IsObject()
  limites?: Record<string, number>;

  @ApiPropertyOptional({ example: { permite_peps: true } })
  @IsOptional()
  @IsObject()
  opciones?: Record<string, boolean>;
}

export class ActualizarPlanDto extends PartialType(
  OmitType(CrearPlanDto, ['sistema'] as const),
) {}

export class ListarPlanesQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sistema?: string;
}
