import { debe, estaVencido } from '@/shared/lib/formato';
import type { Periodo } from '../types';

export function EstadoCobro({ periodo }: { periodo: Periodo }) {
  if (periodo.estado === 'ANULADO') return <span className="marca">Anulado</span>;
  if (estaVencido(periodo)) return <span className="marca mal">Vencido</span>;
  if (!debe(periodo)) return <span className="marca bien">Pagado</span>;
  return (
    <span className="marca falta">
      {Number(periodo.monto_pagado_acumulado) > 0 ? 'Pagó una parte' : 'Por cobrar'}
    </span>
  );
}
