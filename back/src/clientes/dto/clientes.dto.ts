import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CrearClienteDto {
  @ApiProperty({ description: 'Quién paga', example: 'Cliente de prueba' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  nombre!: string;

  @ApiPropertyOptional({
    description: 'NIT del cliente. No se puede repetir',
    example: '3000',
  })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  nit?: string;

  @ApiPropertyOptional({
    description: 'Correo de contacto',
    example: 'cliente@example.com',
  })
  @IsOptional()
  @IsEmail()
  correo?: string;

  @ApiPropertyOptional({
    description: 'Teléfono de contacto',
    example: '70000000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;
}

export class ActualizarClienteDto extends PartialType(CrearClienteDto) {}

export class VincularEmpresaDto {
  @ApiProperty({
    description:
      'Código del sistema, en mayúsculas: LOGISTICA, PLANNER... Se ven en GET /sistemas',
    example: 'LOGISTICA',
  })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({
    description:
      'ID que la empresa tiene dentro de su sistema, como texto. Debe estar registrada con POST /empresas',
    example: 'prueba-1',
  })
  @IsNotEmpty()
  @IsString()
  id_externo!: string;
}
