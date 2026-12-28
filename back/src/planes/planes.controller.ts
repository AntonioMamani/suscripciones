import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  limitarSistema,
  PermitirSistema,
  Quien,
  Solicitante,
} from 'src/seguridad/solicitante';
import {
  ActualizarPlanDto,
  CrearPlanDto,
  ListarPlanesQueryDto,
} from './dto/planes.dto';
import { PlanesService } from './planes.service';

@ApiTags('planes')
@Controller('planes')
export class PlanesController {
  constructor(private readonly servicio: PlanesService) {}

  @Get()
  @PermitirSistema()
  listar(@Query() query: ListarPlanesQueryDto, @Quien() quien: Solicitante) {
    return this.servicio.listar({
      ...query,
      sistema: limitarSistema(quien, query.sistema),
    });
  }

  @Post()
  crear(@Body() dto: CrearPlanDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarPlanDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.actualizar(id, dto, quien.usuario);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @Quien() quien: Solicitante) {
    return this.servicio.eliminar(id, quien.usuario);
  }
}
