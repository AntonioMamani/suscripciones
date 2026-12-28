import { Module } from '@nestjs/common';
import { EmpresasModule } from 'src/empresas/empresas.module';
import { ClientesController } from './clientes.controller';
import { ClientesService } from './clientes.service';

@Module({
  imports: [EmpresasModule],
  controllers: [ClientesController],
  providers: [ClientesService],
})
export class ClientesModule {}
