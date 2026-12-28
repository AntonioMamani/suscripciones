import { Module } from '@nestjs/common';
import { EmpresasEmisorasController } from './empresas-emisoras.controller';
import { EmpresasEmisorasService } from './empresas-emisoras.service';

@Module({
  controllers: [EmpresasEmisorasController],
  providers: [EmpresasEmisorasService],
  exports: [EmpresasEmisorasService],
})
export class EmpresasEmisorasModule {}
