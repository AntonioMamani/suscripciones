import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { ActualizarSistemaDto, CrearSistemaDto } from './dto/sistemas.dto';
import { SistemasService } from './sistemas.service';

@ApiTags('sistemas')
@Controller('sistemas')
export class SistemasController {
  constructor(private readonly servicio: SistemasService) {}

  @Get()
  listar() {
    return this.servicio.listar();
  }

  @Post()
  crear(@Body() dto: CrearSistemaDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Patch(':codigo')
  actualizar(
    @Param('codigo') codigo: string,
    @Body() dto: ActualizarSistemaDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.actualizar(codigo, dto, quien.usuario);
  }

  @Post(':codigo/clave')
  @ApiOperation({
    summary:
      'Generar la clave del sistema (anula la anterior y se muestra una sola vez)',
  })
  renovarClave(@Param('codigo') codigo: string, @Quien() quien: Solicitante) {
    return this.servicio.renovarClave(codigo, quien.usuario);
  }
}
