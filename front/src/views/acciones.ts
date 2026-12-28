import { useEnviar, usePanel } from '../contexto';
import { nombreSistema } from '../formato';
import type { Combo, PlanSuscripcion } from '../types';

export function useBajaSuscripcion(alTerminar: () => Promise<void>) {
  const { confirmar } = usePanel();
  const { enviar } = useEnviar();
  return async (s: PlanSuscripcion) => {
    const si = await confirmar({
      titulo: `Dar de baja ${nombreSistema(s.empresa?.sistema)}`,
      texto: `${s.empresa?.nombre} deja este plan. Lo que ya debe se puede seguir cobrando. Si era parte de un combo, el combo termina y los otros sistemas pierden el descuento que les quedaba.`,
      boton: 'Dar de baja',
    });
    if (si !== null && (await enviar('DELETE', `/planes-suscripcion/${s.id_plan_suscripcion}`)))
      await alTerminar();
  };
}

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
