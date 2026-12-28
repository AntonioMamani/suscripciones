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
  @ApiProperty({
    description:
      'Código del sistema, en mayúsculas: LOGISTICA, PLANNER... Se ven en GET /sistemas',
    example: 'LOGISTICA',
  })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({ description: 'Nombre del plan', example: 'ORO' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  nombre_plan!: string;

  @ApiPropertyOptional({
    description: 'Nota para reconocer el plan',
    example: 'Se cobra por cada vehículo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiProperty({
    description:
      'MENSUAL: se cobra cada mes. ANUAL: cada 12 meses. PERPETUO: se compra una vez y no vence',
    enum: TIPOS_PLAN,
    example: 'MENSUAL',
  })
  @IsIn(TIPOS_PLAN)
  tipo_plan!: (typeof TIPOS_PLAN)[number];

  @ApiProperty({
    description:
      'Precio de cada cobro. Si modo_cobro es POR_UNIDAD, es el precio de una sola unidad',
    example: 50,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio!: number;

  @ApiPropertyOptional({
    description: 'Código de 3 letras',
    default: 'BOB',
    example: 'BOB',
  })
  @IsOptional()
  @IsString()
  @MaxLength(3)
  moneda?: string;

  @ApiPropertyOptional({
    description:
      'FIJO: siempre lo mismo. POR_UNIDAD: precio × cantidad, por ejemplo por cada vehículo',
    enum: MODOS_COBRO,
    default: 'FIJO',
    example: 'POR_UNIDAD',
  })
  @IsOptional()
  @IsIn(MODOS_COBRO)
  modo_cobro?: (typeof MODOS_COBRO)[number];

  @ApiPropertyOptional({
    description:
      'Qué se cuenta para cobrar. Obligatorio con POR_UNIDAD; con FIJO no se envía. LOGISTICA: vehiculos, clientes, viajes, unidades_arrastre, cotizaciones. INVENTARIO: almacenes, productos, usuarios',
    type: String,
    nullable: true,
    example: 'vehiculos',
  })
  @IsOptional()
  @IsString()
  recurso_cobro?: string | null;

  @ApiPropertyOptional({
    description:
      'Cuánto puede tener como máximo. Lo que no pongas queda sin límite. LOGISTICA: vehiculos, clientes, viajes, unidades_arrastre, cotizaciones. INVENTARIO: almacenes, productos, usuarios. Aquí solo se guarda: cada sistema lo hace cumplir',
    example: { vehiculos: 20 },
  })
  @IsOptional()
  @IsObject()
  limites?: Record<string, number>;

  @ApiPropertyOptional({
    description:
      'Qué funciones incluye. Lo que no pongas queda apagado. LOGISTICA: gps_activado. INVENTARIO: permite_peps, permite_ueps, permite_promedio',
    example: { gps_activado: true },
  })
  @IsOptional()
  @IsObject()
  opciones?: Record<string, boolean>;
}

export class ActualizarPlanDto extends PartialType(
  OmitType(CrearPlanDto, ['sistema'] as const),
) {}

export class ListarPlanesQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional({
    description: 'Para ver solo un sistema. Vacío = todos',
  })
  @IsOptional()
  @IsString()
  sistema?: string;
}
