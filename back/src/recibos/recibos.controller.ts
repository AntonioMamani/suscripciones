import {
  Controller,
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
import { ListarRecibosQueryDto } from './dto/recibos.dto';
import { RecibosService } from './recibos.service';

@ApiTags('recibos')
@Controller()
export class RecibosController {
  constructor(private readonly servicio: RecibosService) {}

  @Get('recibos')
  @PermitirSistema()
  listar(@Query() query: ListarRecibosQueryDto, @Quien() quien: Solicitante) {
    return this.servicio.listar({
      ...query,
      sistema: limitarSistema(quien, query.sistema),
    });
  }

  @Post('periodos/:id/prerecibo')
  @ApiOperation({
    summary: 'Emitir el pre-recibo de un periodo (anula el anterior)',
  })
  emitirPrerecibo(
    @Param('id', ParseIntPipe) id: number,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.emitirPrerecibo(id, quien.usuario);
  }
}
