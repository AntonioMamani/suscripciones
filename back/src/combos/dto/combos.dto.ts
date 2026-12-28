import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';
import { CrearDescuentoPlanDto } from 'src/descuentos-plan/dto/descuentos-plan.dto';

/** Descuento de uno de los sistemas del combo. */
export class DetalleComboDto extends OmitType(CrearDescuentoPlanDto, [
  'nombre',
] as const) {}

export class CrearComboDto {
  @ApiProperty({
    description: 'De qué cliente: el id_cliente que devolvió POST /clientes',
    example: 2,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_cliente!: number;

  @ApiProperty({
    description: 'Nombre del combo; sale como motivo del descuento',
    example: 'Combo Logística + Planner',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({
    type: [DetalleComboDto],
    description:
      'Uno por suscripción, de sistemas distintos. El descuento se aplica a los próximos periodos que se creen',
    example: [
      {
        id_plan_suscripcion: 3,
        tipo_descuento: 'PORCENTAJE',
        valor: 10,
        aplica_a: 'TODOS',
        limite_periodos: 2,
      },
      {
        id_plan_suscripcion: 4,
        tipo_descuento: 'PORCENTAJE',
        valor: 10,
        aplica_a: 'TODOS',
        limite_periodos: 2,
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => DetalleComboDto)
  detalles!: DetalleComboDto[];
}

export class FinalizarComboDto {
  @ApiPropertyOptional({
    description: 'Por qué termina',
    example: 'El cliente lo pidió',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;
}

export class ListarCombosQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional({ description: 'Para ver solo los de un cliente' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_cliente?: number;

  @ApiPropertyOptional({
    description: 'Vacío = todos',
    enum: ['ACTIVO', 'FINALIZADO'],
  })
  @IsOptional()
  @IsIn(['ACTIVO', 'FINALIZADO'])
  estado?: string;
}
