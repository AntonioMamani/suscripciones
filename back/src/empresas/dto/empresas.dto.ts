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
      'Código del sistema, en mayúsculas: LOGISTICA, PLANNER... Se ven en GET /sistemas. Obligatorio para el administrador; un sistema siempre usa el suyo',
    example: 'LOGISTICA',
  })
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiProperty({
    description:
      'ID que la empresa tiene dentro de su sistema, como texto. Junto con sistema identifica a la empresa',
    example: 'prueba-1',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  id_externo!: string;

  @ApiProperty({
    description: 'Nombre de la empresa',
    example: 'Empresa de prueba',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  nombre!: string;

  @ApiPropertyOptional({ description: 'NIT de la empresa', example: '2000' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nit?: string;

  @ApiPropertyOptional({
    description: 'Correo de contacto',
    example: 'empresa@example.com',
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

  @ApiPropertyOptional({
    description: 'false: ya no se le puede contratar un plan',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  esta_activo?: boolean;
}

export class EmpresaQueryDto {
  @ApiPropertyOptional({
    description:
      'Código del sistema, en mayúsculas: LOGISTICA, PLANNER... Se ven en GET /sistemas. Obligatorio para el administrador',
    example: 'LOGISTICA',
  })
  @IsOptional()
  @IsString()
  sistema?: string;

  @ApiProperty({
    description: 'ID que la empresa tiene dentro de su sistema, como texto',
    example: '1',
  })
  @IsNotEmpty()
  @IsString()
  id_externo!: string;
}

export class ListarEmpresasQueryDto extends PaginacionQueryDto {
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
}
