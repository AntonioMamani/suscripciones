import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';

export const TIPOS_DOCUMENTO = ['PRERECIBO', 'RECIBO'] as const;

export class ListarRecibosQueryDto extends PaginacionQueryDto {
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
  id_periodo?: number;

  @ApiPropertyOptional({ enum: TIPOS_DOCUMENTO })
  @IsOptional()
  @IsIn(TIPOS_DOCUMENTO)
  tipo_documento?: string;
}
