import { useEnviar, usePanel } from '@/shared/context/PanelContext';
import { nombreSistema } from '@/shared/lib/formato';
import type { PlanSuscripcion } from '../types';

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
