import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CrearClienteDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  nit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  correo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;
}

export class ActualizarClienteDto extends PartialType(CrearClienteDto) {}

export class VincularEmpresaDto {
  @ApiProperty({ example: 'LOGISTICA' })
  @IsNotEmpty()
  @IsString()
  sistema!: string;

  @ApiProperty({ description: 'ID de la empresa en su sistema', example: '15' })
  @IsNotEmpty()
  @IsString()
  id_externo!: string;
}
