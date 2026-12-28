import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { GuardarEmpresaEmisoraDto } from './dto/guardar-empresa-emisora.dto';
import { EmpresasEmisorasService } from './empresas-emisoras.service';

@ApiTags('empresas-emisoras')
@Controller('empresas-emisoras/activa')
export class EmpresasEmisorasController {
  constructor(private readonly servicio: EmpresasEmisorasService) {}

  @Get()
  obtener() {
    return this.servicio.obtener();
  }

  @Put()
  guardar(@Body() dto: GuardarEmpresaEmisoraDto, @Quien() quien: Solicitante) {
    return this.servicio.guardar(dto, quien.usuario);
  }
}
