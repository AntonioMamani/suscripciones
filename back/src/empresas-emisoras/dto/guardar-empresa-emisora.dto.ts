import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class GuardarEmpresaEmisoraDto {
  @ApiPropertyOptional({
    description:
      'Nombre de quien emite los recibos. Obligatorio la primera vez',
    example: 'Emisora de ejemplo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @ApiPropertyOptional({
    description: 'Subtítulo o razón secundaria',
    example: 'Sistemas de gestión',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  subtitulo?: string;

  @ApiPropertyOptional({
    description: 'CI o NIT de quien emite. Obligatorio la primera vez',
    example: '1000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nit?: string;

  @ApiPropertyOptional({
    description: 'Dirección de quien emite. Obligatoria la primera vez',
    example: 'La Paz',
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  direccion?: string;

  @ApiPropertyOptional({
    description: 'Teléfono de contacto',
    example: '70000000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  @ApiPropertyOptional({
    description: 'Correo de soporte o facturación',
    type: String,
    nullable: true,
    example: 'soporte@example.com',
  })
  @IsOptional()
  @ValidateIf(
    (o) => o.correo !== null && o.correo !== undefined && o.correo !== '',
  )
  @IsEmail({}, { message: 'El correo debe tener un formato válido' })
  @MaxLength(150)
  correo?: string | null;

  @ApiPropertyOptional({ description: 'Sitio web', example: 'www.example.com' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  web?: string;

  @ApiPropertyOptional({
    description: 'Nombre para pie de firma',
    example: 'Administración',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  firma?: string;

  @ApiPropertyOptional({
    description: 'Eslogan o nota al pie del recibo',
    example: 'Gracias por su pago',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  eslogan?: string;

  @ApiPropertyOptional({
    description: 'Formas de pago aceptadas',
    example: 'QR, transferencia, efectivo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  formas_pago?: string;

  @ApiPropertyOptional({
    description: 'Titular de la cuenta bancaria',
    example: 'Emisora de ejemplo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titular_cuenta?: string;

  @ApiPropertyOptional({
    description: 'Número y tipo de cuenta bancaria',
    example: '100-200-300',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nro_cuenta?: string;

  @ApiPropertyOptional({
    description: 'Entidad bancaria',
    example: 'Banco de ejemplo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  banco?: string;

  @ApiPropertyOptional({
    description: 'URL o ruta del logo del emisor',
    example: 'https://example.com/logo.png',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logo?: string;
}
