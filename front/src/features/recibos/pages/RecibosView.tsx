import { useState } from 'react';
import type { Periodo } from '@/features/cobros';
import { traerTodo } from '@/shared/api/client';
import { Cabecera, Contenido, Opciones, Tabla, Ventana } from '@/shared/components/ui';
import { useDatos } from '@/shared/context/PanelContext';
import { dinero, etiqueta, fecha, nombrePeriodo, nombreSistema } from '@/shared/lib/formato';
import type { Recibo } from '../types';

export function RecibosView() {
  const [tipo, setTipo] = useState<'' | 'RECIBO' | 'PRERECIBO'>('');
  const [abierto, setAbierto] = useState<Recibo | null>(null);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [recibos, periodos] = await Promise.all([
      traerTodo<Recibo>(auth, '/recibos'),
      traerTodo<Periodo>(auth, '/periodos'),
    ]);
    // El recibo solo trae el número de su cobro; de ahí sale la empresa.
    return { recibos, periodos: new Map(periodos.map((p) => [p.id_periodo, p])) };
  });
  const filas = datos?.recibos.filter((r) => !tipo || r.tipo_documento === tipo) ?? [];
  const deQuien = (r: Recibo) => datos?.periodos.get(r.id_periodo);

  return (
    <>
      <Cabecera
        titulo="Recibos"
        detalle="El recibo sale solo al registrar un pago. El pre-recibo es el aviso antes de pagar."
      />
      <section className="caja" aria-label="Lista de recibos">
        <div className="filtros">
          <Opciones
            nombre="Tipo"
            valor={tipo}
            onCambio={setTipo}
            opciones={[
              ['', 'Todos'],
              ['RECIBO', 'Recibos'],
              ['PRERECIBO', 'Pre-recibos'],
            ]}
          />
        </div>
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={filas.length === 0 && 'No hay documentos de este tipo.'}
        >
          <Tabla columnas={['Número', 'Empresa', 'Cobro', 'Fecha', ['Monto', 'derecha'], '']}>
            {filas.map((r) => {
              const p = deQuien(r);
              return (
                <tr key={r.id_recibo}>
                  <th scope="row" className="corto">
                    {r.nro_recibo}
                    <small>{etiqueta(r.tipo_documento)}</small>
                  </th>
                  <td>
                    {p?.plan_suscripcion?.empresa?.nombre ?? '—'}
                    <small>{nombreSistema(p?.plan_suscripcion?.empresa?.sistema)}</small>
                  </td>
                  <td>{p ? nombrePeriodo(p) : '—'}</td>
                  <td className="corto">{fecha(r.fecha_emision)}</td>
                  <td className="derecha corto">
                    <strong>{dinero(r.monto_total, r.moneda)}</strong>
                  </td>
                  <td className="derecha">
                    <button
                      type="button"
                      aria-label={`Ver ${r.nro_recibo}`}
                      onClick={() => setAbierto(r)}
                    >
                      Ver
                    </button>
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </Contenido>
      </section>
      {abierto && (
        <Ventana
          titulo={`${etiqueta(abierto.tipo_documento)} ${abierto.nro_recibo}`}
          onCerrar={() => setAbierto(null)}
        >
          <div className="formulario">
            <div>
              <strong>{abierto.empresa_emisora?.nombre}</strong>
              <div className="suave">
                NIT {abierto.empresa_emisora?.nit}. {abierto.empresa_emisora?.direccion}
              </div>
            </div>
            <div>
              <div>Para: {deQuien(abierto)?.plan_suscripcion?.empresa?.nombre ?? '—'}</div>
              <div>Fecha: {fecha(abierto.fecha_emision)}</div>
            </div>
            <div className="cuenta separado">
              {abierto.detalles?.map((d) => (
                <div key={d.id_detalle_recibo} className="entre">
                  <span>
                    {d.descripcion}
                    {d.unidades > 1 &&
                      ` (${d.unidades} × ${dinero(d.precio_unitario, abierto.moneda)})`}
                  </span>
                  <span className="corto">{dinero(d.subtotal, abierto.moneda)}</span>
                </div>
              ))}
              <div className="entre total">
                <span>Total</span>
                <span className="cifra">{dinero(abierto.monto_total, abierto.moneda)}</span>
              </div>
            </div>
            <div>
              <a className="boton" href={`#/cobros/${abierto.id_periodo}`}>
                Ver cobro
              </a>
            </div>
          </div>
        </Ventana>
      )}
    </>
  );
}
