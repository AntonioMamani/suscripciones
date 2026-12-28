import {
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { CuotasService } from './cuotas.service';
import { RegistrarCuotaDto } from './dto/cuotas.dto';

/** Solo administrador: ningún método lleva @PermitirSistema(). */
@ApiTags('cuotas')
@Controller('periodos/:id/cuotas')
export class CuotasController {
  constructor(private readonly servicio: CuotasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un pago y emitir su recibo' })
  registrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarCuotaDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.registrar(id, dto, quien.usuario);
  }

  @Delete(':idCuota')
  @ApiOperation({ summary: 'Anular la última cuota del periodo y su recibo' })
  anular(
    @Param('id', ParseIntPipe) id: number,
    @Param('idCuota', ParseIntPipe) idCuota: number,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.anularUltima(id, idCuota, quien.usuario);
  }
}
