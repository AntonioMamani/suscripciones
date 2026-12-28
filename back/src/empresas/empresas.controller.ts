import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  limitarSistema,
  PermitirSistema,
  Quien,
  Solicitante,
} from 'src/seguridad/solicitante';
import { GuardarEmpresaDto, ListarEmpresasQueryDto } from './dto/empresas.dto';
import { EmpresasService } from './empresas.service';

@ApiTags('empresas')
@Controller('empresas')
@PermitirSistema()
export class EmpresasController {
  constructor(private readonly servicio: EmpresasService) {}

  @Get()
  listar(@Query() query: ListarEmpresasQueryDto, @Quien() quien: Solicitante) {
    return this.servicio.listar({
      ...query,
      sistema: limitarSistema(quien, query.sistema),
    });
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar o actualizar una empresa por sistema + id_externo',
  })
  guardar(@Body() dto: GuardarEmpresaDto, @Quien() quien: Solicitante) {
    return this.servicio.guardar(
      limitarSistema(quien, dto.sistema),
      dto,
      quien.usuario,
    );
  }
}
