import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class GuardarEmpresaEmisoraDto {
  @ApiPropertyOptional({ description: 'Nombre comercial del emisor' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @ApiPropertyOptional({ description: 'Subtítulo o razón secundaria' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  subtitulo?: string;

  @ApiPropertyOptional({ description: 'CI o NIT del emisor' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nit?: string;

  @ApiPropertyOptional({ description: 'Dirección fiscal del emisor' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  direccion?: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  @ApiPropertyOptional({
    description: 'Correo de soporte o facturación',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf(
    (o) => o.correo !== null && o.correo !== undefined && o.correo !== '',
  )
  @IsEmail({}, { message: 'El correo debe tener un formato válido' })
  @MaxLength(150)
  correo?: string | null;

  @ApiPropertyOptional({ description: 'Sitio web' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  web?: string;

  @ApiPropertyOptional({ description: 'Nombre para pie de firma' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  firma?: string;

  @ApiPropertyOptional({ description: 'Eslogan o nota al pie del recibo' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  eslogan?: string;

  @ApiPropertyOptional({ description: 'Formas de pago aceptadas' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  formas_pago?: string;

  @ApiPropertyOptional({ description: 'Titular de la cuenta bancaria' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titular_cuenta?: string;

  @ApiPropertyOptional({ description: 'Número y tipo de cuenta bancaria' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nro_cuenta?: string;

  @ApiPropertyOptional({ description: 'Entidad bancaria' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  banco?: string;

  @ApiPropertyOptional({ description: 'URL o ruta del logo del emisor' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logo?: string;
}
