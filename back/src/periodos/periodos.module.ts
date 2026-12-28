import { Module } from '@nestjs/common';
import { EmpresasModule } from 'src/empresas/empresas.module';
import { EstadoCuentaController } from './estado-cuenta.controller';
import { EstadoCuentaService } from './estado-cuenta.service';
import { PeriodosController } from './periodos.controller';
import { PeriodosService } from './periodos.service';

@Module({
  imports: [EmpresasModule],
  controllers: [PeriodosController, EstadoCuentaController],
  providers: [PeriodosService, EstadoCuentaService],
  exports: [PeriodosService],
})
export class PeriodosModule {}
