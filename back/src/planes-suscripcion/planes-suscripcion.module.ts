import { Module } from '@nestjs/common';
import { PlanesSuscripcionController } from './planes-suscripcion.controller';
import { PlanesSuscripcionService } from './planes-suscripcion.service';

@Module({
  controllers: [PlanesSuscripcionController],
  providers: [PlanesSuscripcionService],
  exports: [PlanesSuscripcionService],
})
export class PlanesSuscripcionModule {}
