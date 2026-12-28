import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

export class CrearSistemaDto {
  @ApiProperty({ example: 'INVENTARIO' })
  @Matches(/^[A-Z][A-Z0-9_]{1,49}$/, {
    message: 'codigo debe ir en mayúsculas, sin espacios',
  })
  codigo!: string;

  @ApiProperty({ example: 'Inventarios y ventas' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  url_api?: string;
}

export class ActualizarSistemaDto extends PartialType(
  OmitType(CrearSistemaDto, ['codigo'] as const),
) {
  @ApiPropertyOptional({ description: 'false corta el acceso del sistema' })
  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
