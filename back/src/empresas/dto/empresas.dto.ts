import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';

export class GuardarEmpresaDto {
  @ApiPropertyOptional({
    description:
      'Obligatorio para el administrador; un sistema siempre usa el suyo',
  })
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiProperty({
    description: 'ID de la empresa en su sistema, como texto',
    example: '15',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  id_externo!: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional()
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}

export class EmpresaQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  id_externo!: string;
}

export class ListarEmpresasQueryDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id_externo?: string;
}
