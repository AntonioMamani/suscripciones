import { useState, type ReactNode } from 'react';
import { EstadoCobro, type Periodo } from '@/features/cobros';
import { useFinalizarCombo, type Combo, type DescuentoPlan } from '@/features/combos';
import type { Empresa } from '@/features/empresas';
import { FormSuscripcion, useBajaSuscripcion, type PlanSuscripcion } from '@/features/suscripciones';
import { apiRequest, traerTodo } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario, Tabla, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import {
  debe,
  dinero,
  etiqueta,
  fecha,
  mesDe,
  nombrePeriodo,
  nombreSistema,
  sumarDinero,
  textoDescuento,
} from '@/shared/lib/formato';
import { FormCliente } from '../components/FormCliente';
import type { Cliente } from '../types';

export function ClienteView({ id }: { id: number }) {
  const { ir } = usePanel();
  const [ventana, setVentana] = useState<'editar' | 'empresa' | null>(null);
  const [plan, setPlan] = useState<{ empresa: Empresa; actual?: PlanSuscripcion } | null>(null);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [clientes, empresas, suscripciones, periodos, combos, promos] = await Promise.all([
      traerTodo<Cliente>(auth, '/clientes'),
      traerTodo<Empresa>(auth, '/empresas'),
      traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
      traerTodo<Periodo>(auth, '/periodos'),
      traerTodo<Combo>(auth, '/combos', { id_cliente: id }),
      apiRequest<DescuentoPlan[]>(auth, 'GET', '/descuentos-plan').then((r) => r.data ?? []),
    ]);
    return { clientes, empresas, suscripciones, periodos, combos, promos };
  }, String(id));
  const baja = useBajaSuscripcion(recargar);
  const finalizar = useFinalizarCombo(recargar);

  const cliente = datos?.clientes.find((c) => c.id_cliente === id);
  if (!datos || !cliente)
    return (
      <>
        <Cabecera titulo="Cliente" />
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={
            <>
              Este cliente no existe. <a href="#/clientes">Ver todos</a>
            </>
          }
        >
          {null}
        </Contenido>
      </>
    );

  const empresas = datos.empresas.filter((e) => e.id_cliente === id);
  const periodos = datos.periodos.filter((p) => p.plan_suscripcion?.empresa?.id_cliente === id);
  const combos = datos.combos.filter((c) => c.estado === 'ACTIVO');
  const deuda = periodos.filter(debe);
  const conPlan = empresas.filter((e) =>
    datos.suscripciones.some((s) => s.id_empresa === e.id_empresa),
  );
  const saldo = (l: Periodo[]) =>
    sumarDinero(l.map((p) => ({ monto: p.saldo_pendiente, moneda: p.moneda })));

  const meses = [...new Set(periodos.map((p) => p.fecha_inicio_periodo.slice(0, 7)))].sort();

  return (
    <>
      <Cabecera
        titulo={cliente.nombre}
        detalle={[cliente.nit && `NIT ${cliente.nit}`, cliente.telefono, cliente.correo]
          .filter(Boolean)
          .join(' · ')}
      >
        <button type="button" onClick={() => setVentana('editar')}>
          Editar
        </button>
        <button type="button" onClick={() => setVentana('empresa')}>
          Agregar sistema
        </button>
      </Cabecera>

      <div>
        <div className="suave">Debe en total</div>
        <div className="cifra grande">{saldo(deuda)}</div>
      </div>

      {empresas.length === 0 && (
        <div className="aviso">
          Este cliente todavía no tiene ningún sistema. Agrega uno para poder cobrarle.
        </div>
      )}

      <div className="columnas">
        {empresas.map((e) => {
          const s = datos.suscripciones.find((x) => x.id_empresa === e.id_empresa);
          const promos = datos.promos.filter(
            (d) => s && d.id_plan_suscripcion === s.id_plan_suscripcion,
          );
          return (
            <section key={e.id_empresa} className="caja relleno">
              <div>
                <h2>{nombreSistema(e.sistema)}</h2>
                {e.nombre !== cliente.nombre && <div className="suave">{e.nombre}</div>}
              </div>
              {s ? (
                <>
                  <div className="cuenta">
                    <Dato nombre="Plan">
                      {s.plan?.nombre_plan}, {etiqueta(s.plan?.tipo_plan ?? '').toLowerCase()}
                    </Dato>
                    <Dato nombre="Precio">
                      {dinero(s.precio_final_acordado, s.plan?.moneda)}
                      {s.plan?.modo_cobro === 'POR_UNIDAD' && ' por unidad'}
                    </Dato>
                    <Dato nombre="Vigente hasta">
                      {s.fecha_fin ? fecha(s.fecha_fin) : 'No vence'}
                    </Dato>
                    {promos.map((d) => (
                      <Dato key={d.id_descuento_plan} nombre={d.nombre}>
                        {textoDescuento(d, s.plan?.moneda)}, usado {d.periodos_aplicados ?? 0} de{' '}
                        {d.limite_periodos}
                      </Dato>
                    ))}
                  </div>
                  <div className="fila separado">
                    <button
                      type="button"
                      className="enlace"
                      onClick={() => setPlan({ empresa: e, actual: s })}
                    >
                      Cambiar plan
                    </button>
                    <button type="button" className="peligro" onClick={() => baja(s)}>
                      Dar de baja
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="suave">No tiene un plan contratado.</p>
                  <div>
                    <button type="button" onClick={() => setPlan({ empresa: e })}>
                      Contratar plan
                    </button>
                  </div>
                </>
              )}
            </section>
          );
        })}
      </div>

      {combos.map((c) => (
        <section key={c.id_combo} className="combo">
          <div>
            <h2>{c.nombre}</h2>
            <p>
              Si el cliente deja uno de los sistemas, el combo termina y los otros vuelven a su
              precio normal.
            </p>
          </div>
          <button type="button" onClick={() => finalizar(c)}>
            Finalizar combo
          </button>
        </section>
      ))}
      {combos.length === 0 && new Set(conPlan.map((e) => e.sistema)).size > 1 && (
        <section className="combo">
          <div>
            <h2>Usa más de un sistema</h2>
            <p>Puedes darle un descuento por tenerlos juntos.</p>
          </div>
          <a className="boton" href="#/combos/nuevo">
            Crear combo
          </a>
        </section>
      )}

      <section className="caja">
        <h2>Cobros por mes</h2>
        {meses.length === 0 ? (
          <p className="vacio">Todavía no tiene cobros.</p>
        ) : (
          <Tabla
            columnas={[
              'Mes',
              ...empresas.map((e) => nombreSistema(e.sistema)),
              ['Por cobrar', 'derecha'],
            ]}
          >
            {meses.map((mes) => {
              const delMes = periodos.filter((p) => p.fecha_inicio_periodo.startsWith(mes));
              return (
                <tr key={mes}>
                  <th scope="row">{mesDe(`${mes}-01`)}</th>
                  {empresas.map((e) => (
                    <td key={e.id_empresa}>
                      {delMes
                        .filter((p) => p.plan_suscripcion?.id_empresa === e.id_empresa)
                        .map((p) => (
                          <div key={p.id_periodo} className="fila">
                            <button
                              type="button"
                              className="enlace corto"
                              aria-label={`Ver cobro: ${nombreSistema(e.sistema)}, ${nombrePeriodo(p)}`}
                              onClick={() => ir(`cobros/${p.id_periodo}`)}
                            >
                              {dinero(p.total_periodo, p.moneda)}
                            </button>
                            <EstadoCobro periodo={p} />
                          </div>
                        ))}
                    </td>
                  ))}
                  <td className="derecha corto">
                    <strong>{saldo(delMes)}</strong>
                  </td>
                </tr>
              );
            })}
          </Tabla>
        )}
      </section>

      {ventana === 'editar' && (
        <FormCliente
          cliente={cliente}
          onCerrar={() => setVentana(null)}
          onGuardado={() => {
            setVentana(null);
            void recargar();
          }}
        />
      )}
      {ventana === 'empresa' && (
        <AgregarSistema
          cliente={cliente}
          libres={datos.empresas.filter((e) => !e.id_cliente)}
          onCerrar={() => setVentana(null)}
          onListo={() => {
            setVentana(null);
            void recargar();
          }}
        />
      )}
      {plan && (
        <FormSuscripcion
          empresa={plan.empresa}
          actual={plan.actual}
          onCerrar={() => setPlan(null)}
          onGuardado={() => {
            setPlan(null);
            void recargar();
          }}
        />
      )}
    </>
  );
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="entre">
      <span className="suave">{nombre}</span>
      <span className="derecha">{children}</span>
    </div>
  );
}

function AgregarSistema(props: {
  cliente: Cliente;
  libres: Empresa[];
  onCerrar: () => void;
  onListo: () => void;
}) {
  const { enviar, enviando } = useEnviar();
  const [id, setId] = useState('');

  async function vincular() {
    const empresa = props.libres.find((e) => e.id_empresa === Number(id));
    if (!empresa) return;
    const res = await enviar('POST', `/clientes/${props.cliente.id_cliente}/empresas`, {
      sistema: empresa.sistema,
      id_externo: empresa.id_externo,
    });
    if (res) props.onListo();
  }

  return (
    <Ventana titulo="Agregar sistema" onCerrar={props.onCerrar}>
      {props.libres.length === 0 ? (
        <div className="formulario">
          <p>
            No hay empresas sin cliente. Primero registra la empresa en su sistema y después
            vuelve aquí.
          </p>
          <div>
            <a className="boton" href="#/empresas">
              Ir a Empresas
            </a>
          </div>
        </div>
      ) : (
        <Formulario
          onEnviar={vincular}
          enviando={enviando}
          boton="Agregar"
          onCancelar={props.onCerrar}
        >
          <Campo
            nombre={`¿Qué empresa es de ${props.cliente.nombre}?`}
            ayuda="Salen las que todavía no tienen cliente"
          >
            <select value={id} onChange={(e) => setId(e.target.value)} required>
              <option value="">Elige una empresa</option>
              {props.libres.map((e) => (
                <option key={e.id_empresa} value={e.id_empresa}>
                  {e.nombre} · {nombreSistema(e.sistema)} (ID {e.id_externo})
                </option>
              ))}
            </select>
          </Campo>
        </Formulario>
      )}
    </Ventana>
  );
}
