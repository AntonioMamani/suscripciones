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
  @ApiProperty({
    description:
      'Nombre corto y único: mayúsculas, sin espacios. No se puede cambiar después',
    example: 'INVENTARIO',
  })
  @Matches(/^[A-Z][A-Z0-9_]{1,49}$/, {
    message: 'codigo debe ir en mayúsculas, sin espacios',
  })
  codigo!: string;

  @ApiProperty({
    description: 'Nombre para mostrar',
    example: 'Inventarios y ventas',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiPropertyOptional({
    description:
      'Dirección del sistema, para consultarle cosas más adelante. Hoy no se usa: puedes no enviarla',
    example: 'https://api.ejemplo.com',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  url_api?: string;
}

export class ActualizarSistemaDto extends PartialType(
  OmitType(CrearSistemaDto, ['codigo'] as const),
) {
  @ApiPropertyOptional({
    description: 'false: su clave deja de funcionar. true: vuelve a funcionar',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}
