import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PeriodosService } from 'src/periodos/periodos.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly periodos: PeriodosService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async marcarPeriodosVencidos() {
    try {
      this.logger.log(
        `Periodos marcados como vencidos: ${await this.periodos.marcarVencidos()}`,
      );
    } catch (error) {
      this.logger.error('Error al marcar periodos vencidos', error);
    }
  }
}
