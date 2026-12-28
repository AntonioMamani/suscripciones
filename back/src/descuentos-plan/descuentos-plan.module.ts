import { Module } from '@nestjs/common';
import { DescuentosPlanController } from './descuentos-plan.controller';
import { DescuentosPlanService } from './descuentos-plan.service';

@Module({
  controllers: [DescuentosPlanController],
  providers: [DescuentosPlanService],
  exports: [DescuentosPlanService],
})
export class DescuentosPlanModule {}
