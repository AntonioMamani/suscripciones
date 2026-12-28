import { useEnviar, usePanel } from '@/shared/context/PanelContext';
import type { Combo } from '../types';

export function useFinalizarCombo(alTerminar: () => Promise<void>) {
  const { confirmar } = usePanel();
  const { enviar } = useEnviar();
  return async (c: Combo) => {
    const motivo = await confirmar({
      titulo: 'Finalizar combo',
      texto: `Se pierde el descuento que quedaba de «${c.nombre}». Los cobros ya creados no cambian.`,
      boton: 'Finalizar combo',
      pedirTexto: 'Motivo (opcional)',
    });
    if (motivo === null) return;
    if (await enviar('POST', `/combos/${c.id_combo}/finalizar`, motivo ? { motivo } : {}))
      await alTerminar();
  };
}
