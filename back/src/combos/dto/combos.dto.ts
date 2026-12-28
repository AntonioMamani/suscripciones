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
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_cliente!: number;

  @ApiProperty({ example: 'Combo Logística + Planner' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({
    type: [DetalleComboDto],
    description:
      'Uno por suscripción, de sistemas distintos. El descuento se aplica a los próximos periodos que se creen',
    example: [
      { id_plan_suscripcion: 1, valor: 10, limite_periodos: 2 },
      { id_plan_suscripcion: 2, valor: 10, limite_periodos: 2 },
    ],
  })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => DetalleComboDto)
  detalles!: DetalleComboDto[];
}

export class FinalizarComboDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;
}

export class ListarCombosQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_cliente?: number;

  @ApiPropertyOptional({ enum: ['ACTIVO', 'FINALIZADO'] })
  @IsOptional()
  @IsIn(['ACTIVO', 'FINALIZADO'])
  estado?: string;
}
