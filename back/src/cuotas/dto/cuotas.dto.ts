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
    description:
      'Cuánto pagó. En MENSUAL tiene que ser todo el saldo; en ANUAL, LICENCIA y SOPORTE puede ser una parte',
    example: 900,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  monto_pagado!: number;

  @ApiProperty({
    description: 'Día en que pagó. No puede ser posterior a hoy',
    example: '2026-12-28',
  })
  @IsFechaCalendario('fecha_pago')
  fecha_pago!: string;

  @ApiProperty({ description: 'Cómo pagó', enum: METODOS_PAGO, example: 'QR' })
  @IsIn(METODOS_PAGO)
  metodo_pago!: (typeof METODOS_PAGO)[number];

  @ApiPropertyOptional({
    description: 'Número del comprobante del banco o QR',
    example: '123456',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nro_comprobante_pago?: string;

  @ApiPropertyOptional({ description: 'Nota interna', example: 'Pagó por QR' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
