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
  ActualizarPlanSuscripcionDto,
  ContratarPlanDto,
  ListarPlanesSuscripcionQueryDto,
} from './dto/planes-suscripcion.dto';
import { PlanesSuscripcionService } from './planes-suscripcion.service';

@ApiTags('planes-suscripcion')
@Controller('planes-suscripcion')
export class PlanesSuscripcionController {
  constructor(private readonly servicio: PlanesSuscripcionService) {}

  @Get()
  @PermitirSistema()
  listar(
    @Query() query: ListarPlanesSuscripcionQueryDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.listar({
      ...query,
      sistema: limitarSistema(quien, query.sistema),
    });
  }

  @Post()
  contratar(@Body() dto: ContratarPlanDto, @Quien() quien: Solicitante) {
    return this.servicio.contratar(dto, quien.usuario);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarPlanSuscripcionDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.actualizar(id, dto, quien.usuario);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @Quien() quien: Solicitante) {
    return this.servicio.eliminar(id, quien.usuario);
  }
}
