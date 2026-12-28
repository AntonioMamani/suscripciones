import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  limitarSistema,
  PermitirSistema,
  Quien,
  Solicitante,
} from 'src/seguridad/solicitante';
import {
  CrearPeriodoDto,
  DescuentoPeriodoDto,
  ListarPeriodosQueryDto,
} from './dto/periodos.dto';
import { PeriodosService } from './periodos.service';

@ApiTags('periodos')
@Controller('periodos')
export class PeriodosController {
  constructor(private readonly servicio: PeriodosService) {}

  @Get()
  @PermitirSistema()
  listar(@Query() query: ListarPeriodosQueryDto, @Quien() quien: Solicitante) {
    return this.servicio.listar({
      ...query,
      sistema: limitarSistema(quien, query.sistema),
    });
  }

  @Post()
  crear(@Body() dto: CrearPeriodoDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Anular un periodo sin cuotas (libera el cupo de sus promociones)',
  })
  anular(@Param('id', ParseIntPipe) id: number, @Quien() quien: Solicitante) {
    return this.servicio.anular(id, quien.usuario);
  }

  @Post(':id/descuentos')
  @ApiOperation({
    summary: 'Aplicar un descuento puntual a un periodo sin pagos',
  })
  agregarDescuento(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DescuentoPeriodoDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.agregarDescuento(id, dto, quien.usuario);
  }

  @Delete(':id/descuentos/:idDescuento')
  quitarDescuento(
    @Param('id', ParseIntPipe) id: number,
    @Param('idDescuento', ParseIntPipe) idDescuento: number,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.quitarDescuento(id, idDescuento, quien.usuario);
  }
}
