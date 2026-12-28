import { useState } from 'react';
import type { Cliente } from '@/features/clientes';
import type { PlanSuscripcion } from '@/features/suscripciones';
import { traerTodo } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario, Tabla } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import { dinero, etiqueta, nombreSistema } from '@/shared/lib/formato';
import type { Combo, TipoDescuento } from '../types';

interface Detalle {
  incluido: boolean;
  tipo: TipoDescuento;
  valor: string;
  veces: string;
}

const INICIAL: Detalle = { incluido: true, tipo: 'PORCENTAJE', valor: '10', veces: '2' };

/** Las que pueden entrar en un combo: con plan vigente y sin otro combo activo. */
function disponibles(datos: { suscripciones: PlanSuscripcion[]; combos: Combo[] }, id: number) {
  const ocupadas = new Set(
    datos.combos
      .filter((c) => c.estado === 'ACTIVO')
      .flatMap((c) => c.descuentos?.map((d) => d.id_plan_suscripcion) ?? []),
  );
  return datos.suscripciones.filter(
    (s) => s.empresa?.id_cliente === id && !ocupadas.has(s.id_plan_suscripcion),
  );
}

export function NuevoComboView() {
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [clientes, suscripciones, combos] = await Promise.all([
      traerTodo<Cliente>(auth, '/clientes'),
      traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
      traerTodo<Combo>(auth, '/combos'),
    ]);
    return { clientes, suscripciones, combos };
  });
  const aptos = datos?.clientes.filter(
    (c) =>
      new Set(disponibles(datos, c.id_cliente).map((s) => s.empresa?.sistema)).size > 1,
  );
  return (
    <>
      <Cabecera
        titulo="Nuevo combo"
        detalle="Un descuento por usar dos o más sistemas a la vez."
      />
      <Contenido
        error={error}
        cargando={!datos}
        onReintentar={recargar}
        vacio={
          aptos?.length === 0 && (
            <>
              Ningún cliente puede tener un combo nuevo ahora. Hace falta que tenga planes en dos
              sistemas distintos y que no estén ya en otro combo. <a href="#/clientes">Ver clientes</a>
            </>
          )
        }
      >
        {datos && aptos && (
          <Datos clientes={aptos} suscripcionesDe={(id) => disponibles(datos, id)} />
        )}
      </Contenido>
    </>
  );
}

function Datos(props: {
  clientes: Cliente[];
  suscripcionesDe: (idCliente: number) => PlanSuscripcion[];
}) {
  const { ir } = usePanel();
  const { enviar, enviando } = useEnviar();
  const [cliente, setCliente] = useState(
    props.clientes.length === 1 ? String(props.clientes[0].id_cliente) : '',
  );
  const [nombre, setNombre] = useState('');
  const [detalles, setDetalles] = useState<Record<number, Detalle>>({});

  const suscripciones = cliente ? props.suscripcionesDe(Number(cliente)) : [];
  const vistos = new Set<string>();
  const filas = suscripciones.map((s) => {
    const sistema = s.empresa?.sistema ?? '';
    // Solo cabe una por sistema: si hay dos, se marca la primera.
    const detalle = detalles[s.id_plan_suscripcion] ?? {
      ...INICIAL,
      incluido: !vistos.has(sistema),
    };
    vistos.add(sistema);
    return { s, sistema, detalle };
  });
  const incluidos = filas.filter((f) => f.detalle.incluido);
  const distintos = new Set(incluidos.map((f) => f.sistema)).size;
  const problema =
    incluidos.length < 2
      ? 'Marca al menos dos sistemas.'
      : distintos !== incluidos.length
        ? 'Marca solo una empresa por cada sistema.'
        : '';
  const sugerido = `Combo ${incluidos.map((f) => nombreSistema(f.sistema)).join(' + ')}`;

  const cambiar = (id: number, actual: Detalle, cambio: Partial<Detalle>) =>
    setDetalles((antes) => ({ ...antes, [id]: { ...actual, ...cambio } }));

  async function crear() {
    const res = await enviar('POST', '/combos', {
      id_cliente: Number(cliente),
      nombre: nombre.trim() || sugerido,
      detalles: incluidos.map(({ s, detalle }) => ({
        id_plan_suscripcion: s.id_plan_suscripcion,
        tipo_descuento: detalle.tipo,
        valor: Number(detalle.valor),
        limite_periodos: Number(detalle.veces),
      })),
    });
    if (res) ir(`clientes/${cliente}`);
  }

  return (
    <div className="columnas">
      <section className="caja relleno">
        <Formulario
          onEnviar={() => !problema && void crear()}
          enviando={enviando}
          boton="Crear combo"
          onCancelar={() => ir('combos')}
        >
          <Campo nombre="Cliente" ayuda="Salen los que usan dos o más sistemas">
            <select
              value={cliente}
              onChange={(e) => {
                setCliente(e.target.value);
                setDetalles({});
              }}
              required
            >
              <option value="">Elige un cliente</option>
              {props.clientes.map((c) => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          {cliente && (
            <>
              {filas.map(({ s, sistema, detalle }) => {
                const id = s.id_plan_suscripcion;
                return (
                  <fieldset key={id} className="separado">
                    <label className="casilla">
                      <input
                        type="checkbox"
                        checked={detalle.incluido}
                        onChange={(e) => cambiar(id, detalle, { incluido: e.target.checked })}
                      />
                      <span>
                        {nombreSistema(sistema)}
                        <small style={{ display: 'block' }}>
                          {s.empresa?.nombre}. {etiqueta(s.plan?.tipo_plan ?? '')},{' '}
                          {dinero(s.precio_final_acordado, s.plan?.moneda)}
                        </small>
                      </span>
                    </label>
                    {detalle.incluido && (
                      <div className="fila arriba">
                        <Campo nombre="Tipo">
                          <select
                            value={detalle.tipo}
                            onChange={(e) =>
                              cambiar(id, detalle, { tipo: e.target.value as TipoDescuento })
                            }
                          >
                            <option value="PORCENTAJE">Porcentaje</option>
                            <option value="MONTO_FIJO">Monto fijo</option>
                          </select>
                        </Campo>
                        <Campo nombre="Descuento">
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max={detalle.tipo === 'PORCENTAJE' ? 100 : undefined}
                            value={detalle.valor}
                            onChange={(e) => cambiar(id, detalle, { valor: e.target.value })}
                            required
                          />
                        </Campo>
                        <Campo nombre="Primeros cobros">
                          <input
                            type="number"
                            min={1}
                            value={detalle.veces}
                            onChange={(e) => cambiar(id, detalle, { veces: e.target.value })}
                            required
                          />
                        </Campo>
                      </div>
                    )}
                  </fieldset>
                );
              })}
              <Campo nombre="Nombre del combo">
                <input
                  maxLength={150}
                  placeholder={sugerido}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </Campo>
              {problema && (
                <div className="aviso" role="alert">
                  {problema}
                </div>
              )}
            </>
          )}
        </Formulario>
      </section>

      {!problema && (
        <section className="caja">
          <h2>Así se le cobrará</h2>
          <Previa filas={incluidos} />
          <p className="suave" style={{ padding: 16 }}>
            Cuenta desde el próximo cobro que crees. Si deja uno de los sistemas, el combo termina y
            los otros vuelven a su precio normal.
          </p>
        </section>
      )}
    </div>
  );
}

function Previa({ filas }: { filas: Array<{ s: PlanSuscripcion; detalle: Detalle }> }) {
  const ultimo = Math.max(...filas.map((f) => Number(f.detalle.veces) || 0));
  const cuantos = Math.min(ultimo + 1, 6);
  const precio = ({ s, detalle }: (typeof filas)[number], n: number) => {
    const base = Number(s.precio_final_acordado);
    if (n > Number(detalle.veces)) return base;
    const valor = Number(detalle.valor) || 0;
    const rebaja = detalle.tipo === 'PORCENTAJE' ? (base * valor) / 100 : valor;
    return Math.max(0, Math.round((base - rebaja) * 100) / 100);
  };
  // Un monto fijo se resta del cobro entero, así que por unidad no se puede anticipar.
  const porUnidad = filas.some((f) => f.s.plan?.modo_cobro === 'POR_UNIDAD');
  if (porUnidad)
    return (
      <p style={{ padding: '0 16px' }}>
        Uno de los planes se cobra por cantidad, así que el total se sabrá al crear cada cobro.
      </p>
    );
  return (
    <>
      <Tabla
        columnas={[
          'Cobro',
          ...filas.map((f): [string, 'derecha'] => [
            nombreSistema(f.s.empresa?.sistema),
            'derecha',
          ]),
        ]}
      >
        {Array.from({ length: cuantos }, (_, i) => i + 1).map((n) => (
          <tr key={n}>
            <th scope="row">{n}.º</th>
            {filas.map((f) => {
              const monto = precio(f, n);
              const texto = dinero(monto, f.s.plan?.moneda);
              return (
                <td key={f.s.id_plan_suscripcion} className="derecha corto">
                  {monto < Number(f.s.precio_final_acordado) ? <strong>{texto}</strong> : texto}
                </td>
              );
            })}
          </tr>
        ))}
      </Tabla>
      {ultimo + 1 > cuantos && (
        <p className="suave" style={{ padding: '0 16px' }}>
          El descuento sigue hasta el cobro {ultimo}.
        </p>
      )}
    </>
  );
}
