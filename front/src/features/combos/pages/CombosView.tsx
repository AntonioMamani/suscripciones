import { useState } from 'react';
import type { Cliente } from '@/features/clientes';
import type { PlanSuscripcion } from '@/features/suscripciones';
import { apiRequest, traerTodo } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario, MasOpciones, Tabla, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import {
  etiqueta,
  fecha,
  nombreSistema,
  nombreSuscripcion,
  textoDescuento,
} from '@/shared/lib/formato';
import { useFinalizarCombo } from '../hooks/useFinalizarCombo';
import type { AplicaA, Combo, DescuentoPlan, TipoDescuento } from '../types';

export function CombosView() {
  const { confirmar } = usePanel();
  const { enviar } = useEnviar();
  const [creando, setCreando] = useState(false);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [combos, promos, clientes, suscripciones] = await Promise.all([
      traerTodo<Combo>(auth, '/combos'),
      apiRequest<DescuentoPlan[]>(auth, 'GET', '/descuentos-plan').then((r) => r.data ?? []),
      traerTodo<Cliente>(auth, '/clientes'),
      traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
    ]);
    return { combos, promos, clientes, suscripciones };
  });
  const finalizar = useFinalizarCombo(recargar);
  const sueltas = datos?.promos.filter((p) => !p.id_combo) ?? [];
  const suscripcion = (id: number) =>
    datos?.suscripciones.find((s) => s.id_plan_suscripcion === id);

  async function quitar(p: DescuentoPlan) {
    const si = await confirmar({
      titulo: 'Quitar promoción',
      texto: `«${p.nombre}» ya no se aplicará a los próximos cobros. Los ya creados no cambian.`,
      boton: 'Quitar promoción',
    });
    if (si !== null && (await enviar('DELETE', `/descuentos-plan/${p.id_descuento_plan}`)))
      await recargar();
  }

  return (
    <>
      <Cabecera
        titulo="Combos y promociones"
        detalle="Los descuentos se aplican solos a los próximos cobros que crees."
      >
        <a className="boton principal" href="#/combos/nuevo">
          Nuevo combo
        </a>
      </Cabecera>

      <section className="caja">
        <h2>Combos</h2>
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={
            datos?.combos.length === 0 &&
            'Todavía no hay combos. Sirven para dar un descuento a quien usa dos o más sistemas.'
          }
        >
          <Tabla columnas={['Combo', 'Descuentos', 'Estado', '']}>
            {datos?.combos.map((c) => (
              <tr key={c.id_combo}>
                <th scope="row">
                  {c.nombre}
                  <small>
                    <a href={`#/clientes/${c.id_cliente}`}>
                      {datos.clientes.find((x) => x.id_cliente === c.id_cliente)?.nombre ??
                        'Ver cliente'}
                    </a>
                  </small>
                </th>
                <td>
                  {c.descuentos?.map((d) => {
                    const s = suscripcion(d.id_plan_suscripcion);
                    const usados = datos.promos.find(
                      (p) => p.id_descuento_plan === d.id_descuento_plan,
                    )?.periodos_aplicados;
                    return (
                      <div key={d.id_descuento_plan}>
                        {s ? nombreSistema(s.empresa?.sistema) : 'Sistema dado de baja'}:{' '}
                        {textoDescuento(d, s?.plan?.moneda)}
                        {usados !== undefined && `, usado ${usados} de ${d.limite_periodos}`}
                      </div>
                    );
                  })}
                </td>
                <td>
                  {c.estado === 'ACTIVO' ? (
                    <span className="marca bien">Activo</span>
                  ) : (
                    <>
                      <span className="marca">Finalizado</span>
                      <small>
                        {fecha(c.fecha_fin)}
                        {c.motivo_fin && `. ${c.motivo_fin}`}
                      </small>
                    </>
                  )}
                </td>
                <td className="derecha">
                  {c.estado === 'ACTIVO' && (
                    <button type="button" className="peligro" onClick={() => finalizar(c)}>
                      Finalizar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>

      {datos && (
        <section className="caja">
          <div className="filtros">
            <h2>Promociones de un solo sistema</h2>
            <button type="button" onClick={() => setCreando(true)}>
              Nueva promoción
            </button>
          </div>
          {sueltas.length === 0 ? (
            <p className="vacio">No hay promociones activas.</p>
          ) : (
            <Tabla columnas={['Promoción', 'Para quién', 'Descuento', 'Usado', '']}>
              {sueltas.map((p) => {
                const s = suscripcion(p.id_plan_suscripcion);
                return (
                  <tr key={p.id_descuento_plan}>
                    <th scope="row">{p.nombre}</th>
                    <td>
                      {s ? (
                        <>
                          {s.empresa?.nombre}
                          <small>{nombreSistema(s.empresa?.sistema)}</small>
                        </>
                      ) : (
                        <span className="suave">Suscripción dada de baja</span>
                      )}
                    </td>
                    <td>
                      {textoDescuento(p, s?.plan?.moneda)}
                      {p.aplica_a !== 'TODOS' && <small>Solo {etiqueta(p.aplica_a)}</small>}
                    </td>
                    <td className="corto">
                      {p.periodos_aplicados ?? 0} de {p.limite_periodos}
                    </td>
                    <td className="derecha">
                      <button type="button" className="peligro" onClick={() => quitar(p)}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </Tabla>
          )}
        </section>
      )}

      {creando && datos && (
        <NuevaPromo
          suscripciones={datos.suscripciones}
          onCerrar={() => setCreando(false)}
          onCreada={() => {
            setCreando(false);
            void recargar();
          }}
        />
      )}
    </>
  );
}

function NuevaPromo(props: {
  suscripciones: PlanSuscripcion[];
  onCerrar: () => void;
  onCreada: () => void;
}) {
  const { enviar, enviando } = useEnviar();
  const [id, setId] = useState('');
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoDescuento>('PORCENTAJE');
  const [valor, setValor] = useState('10');
  const [veces, setVeces] = useState('1');
  const [aplica, setAplica] = useState<AplicaA>('TODOS');

  async function crear() {
    const res = await enviar('POST', '/descuentos-plan', {
      id_plan_suscripcion: Number(id),
      nombre: nombre.trim(),
      tipo_descuento: tipo,
      valor: Number(valor),
      aplica_a: aplica,
      limite_periodos: Number(veces),
    });
    if (res) props.onCreada();
  }

  return (
    <Ventana titulo="Nueva promoción" onCerrar={props.onCerrar}>
      <Formulario
        onEnviar={crear}
        enviando={enviando}
        boton="Crear promoción"
        onCancelar={props.onCerrar}
      >
        <Campo nombre="¿Para quién?">
          <select value={id} onChange={(e) => setId(e.target.value)} required>
            <option value="">Elige una empresa</option>
            {props.suscripciones.map((s) => (
              <option key={s.id_plan_suscripcion} value={s.id_plan_suscripcion}>
                {nombreSuscripcion(s)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo nombre="Nombre">
          <input
            maxLength={150}
            placeholder="Promo de lanzamiento"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </Campo>
        <div className="fila arriba">
          <Campo nombre="Tipo">
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoDescuento)}>
              <option value="PORCENTAJE">Porcentaje</option>
              <option value="MONTO_FIJO">Monto fijo</option>
            </select>
          </Campo>
          <Campo nombre="Cuánto">
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={tipo === 'PORCENTAJE' ? 100 : undefined}
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
          </Campo>
          <Campo nombre="En cuántos cobros">
            <input
              type="number"
              min={1}
              value={veces}
              onChange={(e) => setVeces(e.target.value)}
              required
            />
          </Campo>
        </div>
        <MasOpciones>
          <Campo nombre="Aplica a">
            <select value={aplica} onChange={(e) => setAplica(e.target.value as AplicaA)}>
              {(['TODOS', 'MENSUAL', 'ANUAL', 'LICENCIA', 'SOPORTE'] as const).map((a) => (
                <option key={a} value={a}>
                  {etiqueta(a)}
                </option>
              ))}
            </select>
          </Campo>
        </MasOpciones>
      </Formulario>
    </Ventana>
  );
}
