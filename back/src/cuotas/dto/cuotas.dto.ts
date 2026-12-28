import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { IsFechaCalendario } from 'src/utils/fechas-suscripcion';

export const METODOS_PAGO = [
  'EFECTIVO',
  'QR',
  'DEPOSITO_BANCARIO',
  'TRANSFERENCIA',
] as const;

export class RegistrarCuotaDto {
  @ApiProperty({
    description: 'En MENSUAL debe ser igual al saldo pendiente',
    example: 100,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  monto_pagado!: number;

  @ApiProperty({
    description: 'Día en que se pagó, no posterior a hoy',
    example: '2026-12-10',
  })
  @IsFechaCalendario('fecha_pago')
  fecha_pago!: string;

  @ApiProperty({ enum: METODOS_PAGO })
  @IsIn(METODOS_PAGO)
  metodo_pago!: (typeof METODOS_PAGO)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nro_comprobante_pago?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
