import { Module } from '@nestjs/common';
import { EmpresasEmisorasModule } from 'src/empresas-emisoras/empresas-emisoras.module';
import { RecibosModule } from 'src/recibos/recibos.module';
import { CuotasController } from './cuotas.controller';
import { CuotasService } from './cuotas.service';

@Module({
  imports: [EmpresasEmisorasModule, RecibosModule],
  controllers: [CuotasController],
  providers: [CuotasService],
})
export class CuotasModule {}
