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
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { DescuentosPlanService } from './descuentos-plan.service';
import {
  ActualizarDescuentoPlanDto,
  CrearDescuentoPlanDto,
  ListarDescuentosPlanQueryDto,
} from './dto/descuentos-plan.dto';

@ApiTags('descuentos-plan')
@Controller('descuentos-plan')
export class DescuentosPlanController {
  constructor(private readonly servicio: DescuentosPlanService) {}

  @Get()
  listar(@Query() query: ListarDescuentosPlanQueryDto) {
    return this.servicio.listar(query);
  }

  @Post()
  crear(@Body() dto: CrearDescuentoPlanDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarDescuentoPlanDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.actualizar(id, dto, quien.usuario);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @Quien() quien: Solicitante) {
    return this.servicio.eliminar(id, quien.usuario);
  }
}
