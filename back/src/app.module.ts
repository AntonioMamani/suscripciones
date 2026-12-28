import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ClientesModule } from './clientes/clientes.module';
import { CombosModule } from './combos/combos.module';
import { CuotasModule } from './cuotas/cuotas.module';
import { DescuentosPlanModule } from './descuentos-plan/descuentos-plan.module';
import { EmpresasEmisorasModule } from './empresas-emisoras/empresas-emisoras.module';
import { EmpresasModule } from './empresas/empresas.module';
import { PeriodosModule } from './periodos/periodos.module';
import { PlanesSuscripcionModule } from './planes-suscripcion/planes-suscripcion.module';
import { PlanesModule } from './planes/planes.module';
import { PrismaModule } from './prisma/prisma.module';
import { RecibosModule } from './recibos/recibos.module';
import { AccesoGuard } from './seguridad/acceso.guard';
import { SistemasModule } from './sistemas/sistemas.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    SistemasModule,
    EmpresasModule,
    ClientesModule,
    PlanesModule,
    PlanesSuscripcionModule,
    DescuentosPlanModule,
    CombosModule,
    PeriodosModule,
    CuotasModule,
    RecibosModule,
    EmpresasEmisorasModule,
    TasksModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: AccesoGuard }],
})
export class AppModule {}
