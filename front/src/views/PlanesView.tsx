import { useState } from 'react';
import { apiRequest, traerTodo } from '../api';
import { CARACTERISTICAS } from '../caracteristicas';
import { useDatos, useEnviar, usePanel } from '../contexto';
import { dinero, etiqueta, mismoContenido, nombreCaracteristica, nombreSistema } from '../formato';
import type { ModoCobro, Plan, Sistema, TipoPlan } from '../types';
import {
  Cabecera,
  Campo,
  Contenido,
  Formulario,
  MasOpciones,
  Opciones,
  Tabla,
  Ventana,
} from '../ui';
import { EditorLimites, EditorOpciones } from './EditorCaracteristicas';

export function PlanesView() {
  const { esAdmin, confirmar } = usePanel();
  const { enviar } = useEnviar();
  const [ventana, setVentana] = useState<Plan | 'nuevo' | null>(null);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [planes, sistemas] = await Promise.all([
      traerTodo<Plan>(auth, '/planes'),
      auth.sistema
        ? []
        : apiRequest<Sistema[]>(auth, 'GET', '/sistemas').then((r) => r.data ?? []),
    ]);
    return {
      planes: planes.sort((a, b) => a.sistema.localeCompare(b.sistema)),
      codigos: sistemas.map((s) => s.codigo),
    };
  });

  async function retirar(p: Plan) {
    const si = await confirmar({
      titulo: `Dejar de vender ${p.nombre_plan}`,
      texto: 'Ya no se podrá contratar. Quienes lo tienen siguen igual.',
      boton: 'Dejar de vender',
    });
    if (si !== null && (await enviar('DELETE', `/planes/${p.id_plan}`))) await recargar();
  }

  return (
    <>
      <Cabecera titulo="Planes" detalle="Lo que vendes: precio y qué incluye.">
        {esAdmin && (
          <button
            type="button"
            className="principal"
            disabled={!datos}
            onClick={() => setVentana('nuevo')}
          >
            Nuevo plan
          </button>
        )}
      </Cabecera>
      <section className="caja" aria-label="Lista de planes">
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={datos?.planes.length === 0 && 'Todavía no hay planes.'}
        >
          <Tabla columnas={['Plan', 'Se cobra', ['Precio', 'derecha'], 'Incluye', '']}>
            {datos?.planes.map((p) => (
              <tr key={p.id_plan}>
                <th scope="row">
                  {p.nombre_plan}
                  <small>
                    {nombreSistema(p.sistema)}
                    {p.descripcion && `. ${p.descripcion}`}
                  </small>
                </th>
                <td>{etiqueta(p.tipo_plan)}</td>
                <td className="derecha corto">
                  {dinero(p.precio, p.moneda)}
                  {p.recurso_cobro && (
                    <small>× {nombreCaracteristica(p.recurso_cobro).toLowerCase()}</small>
                  )}
                </td>
                <td>
                  <Incluye limites={p.limites} opciones={p.opciones} />
                </td>
                <td className="derecha">
                  {esAdmin && (
                    <div className="fila">
                      <button type="button" onClick={() => setVentana(p)}>
                        Editar
                      </button>
                      <button type="button" className="peligro corto" onClick={() => retirar(p)}>
                        Dejar de vender
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>
      {ventana && datos && (
        <FormPlan
          plan={ventana === 'nuevo' ? undefined : ventana}
          codigos={datos.codigos}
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

export function Incluye(props: {
  limites: Record<string, number> | null;
  opciones: Record<string, boolean> | null;
}) {
  const partes = [
    ...Object.entries(props.limites ?? {}).map(
      ([k, v]) => `Hasta ${v} ${nombreCaracteristica(k).toLowerCase()}`,
    ),
    ...Object.entries(props.opciones ?? {})
      .filter(([, v]) => v)
      .map(([k]) => nombreCaracteristica(k)),
  ];
  return partes.length ? partes.join(', ') : <span className="suave">Sin límites</span>;
}

function FormPlan(props: {
  plan?: Plan;
  codigos: string[];
  onCerrar: () => void;
  onGuardado: () => void;
}) {
  const { plan } = props;
  const { enviar, enviando } = useEnviar();
  const [sistema, setSistema] = useState(plan?.sistema ?? props.codigos[0] ?? '');
  const [nombre, setNombre] = useState(plan?.nombre_plan ?? '');
  const [descripcion, setDescripcion] = useState(plan?.descripcion ?? '');
  const [tipo, setTipo] = useState<TipoPlan>(plan?.tipo_plan ?? 'MENSUAL');
  const [precio, setPrecio] = useState(plan ? String(Number(plan.precio)) : '');
  const [moneda, setMoneda] = useState(plan?.moneda ?? 'BOB');
  const [modo, setModo] = useState<ModoCobro>(plan?.modo_cobro ?? 'FIJO');
  const [recurso, setRecurso] = useState(plan?.recurso_cobro ?? '');
  const [limites, setLimites] = useState<Record<string, number>>(plan?.limites ?? {});
  const [opciones, setOpciones] = useState<Record<string, boolean>>(plan?.opciones ?? {});
  const recursos = CARACTERISTICAS[sistema]?.limites;

  async function guardar() {
    const cuerpo: Record<string, unknown> = {
      nombre_plan: nombre.trim(),
      descripcion: descripcion.trim() || null,
      tipo_plan: tipo,
      precio: Number(precio),
      moneda: moneda.trim().toUpperCase(),
      modo_cobro: modo,
    };
    if (modo === 'POR_UNIDAD') cuerpo.recurso_cobro = recurso.trim();
    const activas = Object.fromEntries(Object.entries(opciones).filter(([, v]) => v));
    if (!mismoContenido(limites, plan?.limites)) cuerpo.limites = limites;
    if (!mismoContenido(activas, plan?.opciones)) cuerpo.opciones = activas;
    const res = plan
      ? await enviar('PATCH', `/planes/${plan.id_plan}`, cuerpo)
      : await enviar('POST', '/planes', { ...cuerpo, sistema });
    if (res) props.onGuardado();
  }

  return (
    <Ventana titulo={plan ? 'Editar plan' : 'Nuevo plan'} onCerrar={props.onCerrar}>
      <Formulario
        onEnviar={guardar}
        enviando={enviando}
        boton={plan ? 'Guardar' : 'Crear plan'}
        onCancelar={props.onCerrar}
      >
        {plan && (
          <div className="aviso">
            Quienes ya lo contrataron conservan su precio y sus límites. Las funciones, la moneda y
            la forma de cobro sí cambian para ellos.
          </div>
        )}
        <div className="fila arriba">
          <Campo nombre="Sistema">
            <select
              value={sistema}
              onChange={(e) => {
                setSistema(e.target.value);
                setRecurso('');
                setLimites({});
                setOpciones({});
              }}
              disabled={!!plan}
              required
            >
              {(plan ? [plan.sistema] : props.codigos).map((c) => (
                <option key={c} value={c}>
                  {nombreSistema(c)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo nombre="Nombre">
            <input
              maxLength={100}
              placeholder="ORO"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </Campo>
        </div>
        <fieldset>
          <legend>¿Cada cuánto se cobra?</legend>
          <Opciones
            nombre="¿Cada cuánto se cobra?"
            valor={tipo}
            onCambio={setTipo}
            opciones={[
              ['MENSUAL', 'Cada mes'],
              ['ANUAL', 'Cada año'],
              ['PERPETUO', 'Una sola vez'],
            ]}
          />
        </fieldset>
        <fieldset>
          <legend>¿Cómo se calcula?</legend>
          <Opciones
            nombre="¿Cómo se calcula?"
            valor={modo}
            onCambio={setModo}
            opciones={[
              ['FIJO', 'Precio fijo'],
              ['POR_UNIDAD', 'Por cantidad'],
            ]}
          />
        </fieldset>
        <div className="fila arriba">
          {modo === 'POR_UNIDAD' && (
            <Campo nombre="¿Qué se cuenta?">
              {recursos ? (
                <select value={recurso} onChange={(e) => setRecurso(e.target.value)} required>
                  <option value="">Elige</option>
                  {recursos.map((r) => (
                    <option key={r} value={r}>
                      {nombreCaracteristica(r)}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={recurso} onChange={(e) => setRecurso(e.target.value)} required />
              )}
            </Campo>
          )}
          <Campo nombre={modo === 'POR_UNIDAD' ? 'Precio por cada uno' : 'Precio'}>
            <input
              type="number"
              step="0.01"
              min="0"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              required
            />
          </Campo>
          <Campo nombre="Moneda">
            <input
              maxLength={3}
              minLength={3}
              value={moneda}
              onChange={(e) => setMoneda(e.target.value.toUpperCase())}
              required
            />
          </Campo>
        </div>
        <EditorLimites sistema={sistema} valor={limites} onCambio={setLimites} />
        <EditorOpciones sistema={sistema} valor={opciones} onCambio={setOpciones} />
        <MasOpciones abierto={!!plan?.descripcion}>
          <Campo nombre="Descripción">
            <input
              maxLength={500}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </Campo>
        </MasOpciones>
      </Formulario>
    </Ventana>
  );
}
