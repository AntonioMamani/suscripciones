import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EmpresaQueryDto } from 'src/empresas/dto/empresas.dto';
import {
  limitarSistema,
  PermitirSistema,
  Quien,
  Solicitante,
} from 'src/seguridad/solicitante';
import { EstadoCuentaService } from './estado-cuenta.service';

@ApiTags('estado-cuenta')
@Controller('estado-cuenta')
export class EstadoCuentaController {
  constructor(private readonly servicio: EstadoCuentaService) {}

  @Get()
  @PermitirSistema()
  @ApiOperation({
    summary:
      'Si la empresa está AL_DIA, POR_VENCER o EN_MORA, con los límites y opciones de su plan',
  })
  consultar(@Query() query: EmpresaQueryDto, @Quien() quien: Solicitante) {
    return this.servicio.consultar(
      limitarSistema(quien, query.sistema),
      query.id_externo,
    );
  }
}
