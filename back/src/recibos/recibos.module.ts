import { Module } from '@nestjs/common';
import { EmpresasEmisorasModule } from 'src/empresas-emisoras/empresas-emisoras.module';
import { RecibosController } from './recibos.controller';
import { RecibosService } from './recibos.service';

@Module({
  imports: [EmpresasEmisorasModule],
  controllers: [RecibosController],
  providers: [RecibosService],
  exports: [RecibosService],
})
export class RecibosModule {}
