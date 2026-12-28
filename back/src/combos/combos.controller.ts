import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { CombosService } from './combos.service';
import {
  CrearComboDto,
  FinalizarComboDto,
  ListarCombosQueryDto,
} from './dto/combos.dto';

@ApiTags('combos')
@Controller('combos')
export class CombosController {
  constructor(private readonly servicio: CombosService) {}

  @Get()
  listar(@Query() query: ListarCombosQueryDto) {
    return this.servicio.listar(query);
  }

  @Post()
  crear(@Body() dto: CrearComboDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Post(':id/finalizar')
  @ApiOperation({
    summary: 'Cerrar el combo: se pierden los descuentos que quedaban',
  })
  finalizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FinalizarComboDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.finalizar(id, dto?.motivo, quien.usuario);
  }
}
