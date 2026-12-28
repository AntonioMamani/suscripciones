import { Module } from '@nestjs/common';
import { PeriodosModule } from 'src/periodos/periodos.module';
import { TasksService } from './tasks.service';

@Module({ imports: [PeriodosModule], providers: [TasksService] })
export class TasksModule {}
