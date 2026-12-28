import { useState } from 'react';
import { traerTodo } from '@/shared/api/client';
import { Cabecera, Contenido, Tabla } from '@/shared/components/ui';
import { useDatos, usePanel } from '@/shared/context/PanelContext';
import { dinero, etiqueta, fecha, nombreSistema } from '@/shared/lib/formato';
import { FormSuscripcion } from '../components/FormSuscripcion';
import { useBajaSuscripcion } from '../hooks/useBajaSuscripcion';
import type { PlanSuscripcion } from '../types';

export function SuscripcionesView() {
  const { esAdmin } = usePanel();
  const [ventana, setVentana] = useState<PlanSuscripcion | 'nueva' | null>(null);
  const { datos, error, recargar } = useDatos((auth) =>
    traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
  );
  const baja = useBajaSuscripcion(recargar);

  return (
    <>
      <Cabecera titulo="Suscripciones" detalle="Qué plan tiene contratado cada empresa.">
        {esAdmin && (
          <button type="button" className="principal" onClick={() => setVentana('nueva')}>
            Contratar plan
          </button>
        )}
      </Cabecera>
      <section className="caja" aria-label="Lista de suscripciones">
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={datos?.length === 0 && 'Ninguna empresa tiene un plan contratado.'}
        >
          <Tabla columnas={['Empresa', 'Plan', ['Precio', 'derecha'], 'Vigente hasta', '']}>
            {datos?.map((s) => (
              <tr key={s.id_plan_suscripcion}>
                <th scope="row">
                  {s.empresa?.nombre}
                  <small>{nombreSistema(s.empresa?.sistema)}</small>
                </th>
                <td>
                  {s.plan?.nombre_plan}
                  <small>
                    {etiqueta(s.plan?.tipo_plan ?? '')}
                    {s.soporte_cada_meses &&
                      `, soporte cada ${s.soporte_cada_meses} meses a ${dinero(s.precio_soporte, s.plan?.moneda)}`}
                  </small>
                </td>
                <td className="derecha corto">
                  {dinero(s.precio_final_acordado, s.plan?.moneda)}
                  {s.plan?.modo_cobro === 'POR_UNIDAD' && <small>por unidad</small>}
                </td>
                <td className="corto">{s.fecha_fin ? fecha(s.fecha_fin) : 'No vence'}</td>
                <td className="derecha">
                  {esAdmin && (
                    <div className="fila">
                      <button type="button" onClick={() => setVentana(s)}>
                        Cambiar
                      </button>
                      <button type="button" className="peligro corto" onClick={() => baja(s)}>
                        Dar de baja
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>
      {ventana && (
        <FormSuscripcion
          empresa={ventana === 'nueva' ? undefined : ventana.empresa}
          actual={ventana === 'nueva' ? undefined : ventana}
          onCerrar={() => setVentana(null)}
          onGuardado={() => {
            setVentana(null);
            void recargar();
          }}
        />
      )}
    </>
  );
}
