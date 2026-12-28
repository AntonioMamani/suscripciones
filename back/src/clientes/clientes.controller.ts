import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaginacionQueryDto } from 'src/common/pagination/dto/paginacion-query.dto';
import { Quien, Solicitante } from 'src/seguridad/solicitante';
import { ClientesService } from './clientes.service';
import {
  ActualizarClienteDto,
  CrearClienteDto,
  VincularEmpresaDto,
} from './dto/clientes.dto';

@ApiTags('clientes')
@Controller('clientes')
export class ClientesController {
  constructor(private readonly servicio: ClientesService) {}

  @Get()
  listar(@Query() query: PaginacionQueryDto) {
    return this.servicio.listar(query);
  }

  @Post()
  crear(@Body() dto: CrearClienteDto, @Quien() quien: Solicitante) {
    return this.servicio.crear(dto, quien.usuario);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarClienteDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.actualizar(id, dto, quien.usuario);
  }

  @Post(':id/empresas')
  vincularEmpresa(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VincularEmpresaDto,
    @Quien() quien: Solicitante,
  ) {
    return this.servicio.vincularEmpresa(id, dto, quien.usuario);
  }
}
