import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';

export const TIPOS_DOCUMENTO = ['PRERECIBO', 'RECIBO'] as const;

export class ListarRecibosQueryDto extends PaginacionQueryDto {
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

  @ApiPropertyOptional({ description: 'Para ver solo los de un cobro' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_periodo?: number;

  @ApiPropertyOptional({
    description:
      'PRERECIBO: aviso antes de pagar. RECIBO: comprobante del pago. Vacío = ambos',
    enum: TIPOS_DOCUMENTO,
  })
  @IsOptional()
  @IsIn(TIPOS_DOCUMENTO)
  tipo_documento?: string;
}
