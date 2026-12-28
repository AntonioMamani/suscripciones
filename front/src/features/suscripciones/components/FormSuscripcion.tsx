import { useState } from 'react';
import type { Empresa } from '@/features/empresas';
import type { Plan } from '@/features/planes';
import { hoyIso, traerTodo } from '@/shared/api/client';
import { EditorLimites, EditorOpciones } from '@/shared/components/EditorCaracteristicas';
import { Campo, Contenido, Formulario, MasOpciones, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar } from '@/shared/context/PanelContext';
import { dinero, etiqueta, mismoContenido, nombreSistema, soloFecha } from '@/shared/lib/formato';
import type { PlanSuscripcion } from '../types';

interface Props {
  /** Si falta, se elige entre las que no tienen plan. */
  empresa?: Empresa;
  actual?: PlanSuscripcion;
  onCerrar: () => void;
  onGuardado: () => void;
}

export function FormSuscripcion(props: Props) {
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [planes, empresas, suscripciones] = await Promise.all([
      traerTodo<Plan>(auth, '/planes'),
      props.empresa ? [] : traerTodo<Empresa>(auth, '/empresas'),
      props.empresa ? [] : traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
    ]);
    const ocupadas = new Set(suscripciones.map((s) => s.id_empresa));
    return { planes, empresas: empresas.filter((e) => !ocupadas.has(e.id_empresa)) };
  });
  return (
    <Ventana
      titulo={props.actual ? 'Cambiar suscripción' : 'Contratar plan'}
      onCerrar={props.onCerrar}
    >
      <Contenido
        error={error}
        cargando={!datos}
        onReintentar={recargar}
        vacio={
          !props.empresa &&
          datos?.empresas.length === 0 && (
            <>
              Todas las empresas ya tienen un plan. Para agregar otra, ve a{' '}
              <a href="#/empresas">Empresas</a>.
            </>
          )
        }
      >
        {datos && <Datos {...props} planes={datos.planes} empresas={datos.empresas} />}
      </Contenido>
    </Ventana>
  );
}

function Datos(props: Props & { planes: Plan[]; empresas: Empresa[] }) {
  const { actual } = props;
  const { enviar, enviando } = useEnviar();
  const [empresa, setEmpresa] = useState(props.empresa);
  const [idPlan, setIdPlan] = useState(actual ? String(actual.id_plan) : '');
  const [precio, setPrecio] = useState(actual ? String(Number(actual.precio_final_acordado)) : '');
  const [inicio, setInicio] = useState(actual ? soloFecha(actual.fecha_inicio) : hoyIso());
  const [fin, setFin] = useState(soloFecha(actual?.fecha_fin));
  const [soporteMeses, setSoporteMeses] = useState(String(actual?.soporte_cada_meses ?? ''));
  const [soportePrecio, setSoportePrecio] = useState(String(actual?.precio_soporte ?? ''));
  const [limites, setLimites] = useState<Record<string, number>>(actual?.limites ?? {});
  const [opciones, setOpciones] = useState<Record<string, boolean>>({
    ...actual?.plan?.opciones,
    ...actual?.opciones,
  });

  // El plan actual puede estar fuera de venta: igual tiene que aparecer.
  const planes = props.planes.filter((p) => p.sistema === empresa?.sistema);
  if (actual?.plan && !planes.some((p) => p.id_plan === actual.id_plan)) planes.push(actual.plan);
  const plan = planes.find((p) => p.id_plan === Number(idPlan));
  const cambiaPlan = !!actual && Number(idPlan) !== actual.id_plan;

  function elegirPlan(valor: string) {
    setIdPlan(valor);
    const nuevo = planes.find((p) => p.id_plan === Number(valor));
    setPrecio(nuevo ? String(Number(nuevo.precio)) : '');
    setLimites(nuevo?.limites ?? {});
    setOpciones(nuevo?.opciones ?? {});
    setFin('');
  }

  async function guardar() {
    if (!empresa || !plan) return;
    const perpetuo = plan.tipo_plan === 'PERPETUO';
    // Solo se manda lo que cambia: lo demás lo resuelve el back (fecha de fin, copia de límites).
    const cuerpo: Record<string, unknown> = {};
    if (!actual || cambiaPlan) cuerpo.id_plan = plan.id_plan;
    if (!actual || cambiaPlan || Number(precio) !== Number(actual.precio_final_acordado))
      cuerpo.precio_final_acordado = Number(precio);
    if (!actual || inicio !== soloFecha(actual.fecha_inicio)) cuerpo.fecha_inicio = inicio;
    if (!perpetuo && fin && (cambiaPlan || fin !== soloFecha(actual?.fecha_fin)))
      cuerpo.fecha_fin = fin;
    if (perpetuo && soporteMeses) cuerpo.soporte_cada_meses = Number(soporteMeses);
    if (perpetuo && soportePrecio) cuerpo.precio_soporte = Number(soportePrecio);
    const limitesBase = actual && !cambiaPlan ? actual.limites : plan.limites;
    if (!mismoContenido(limites, limitesBase)) cuerpo.limites = limites;
    const propias = Object.fromEntries(
      Object.entries(opciones).filter(([k, v]) => v !== (plan.opciones?.[k] ?? false)),
    );
    if (!mismoContenido(propias, actual?.opciones)) cuerpo.opciones = propias;

    const res = actual
      ? await enviar('PATCH', `/planes-suscripcion/${actual.id_plan_suscripcion}`, cuerpo)
      : await enviar('POST', '/planes-suscripcion', {
          ...cuerpo,
          sistema: empresa.sistema,
          id_externo: empresa.id_externo,
        });
    if (res) props.onGuardado();
  }

  return (
    <Formulario
      onEnviar={guardar}
      enviando={enviando}
      boton={actual ? 'Guardar cambios' : 'Contratar'}
      onCancelar={props.onCerrar}
    >
      {props.empresa ? (
        <p>
          <strong>{props.empresa.nombre}</strong>, {nombreSistema(props.empresa.sistema)}
        </p>
      ) : (
        <Campo nombre="Empresa" ayuda="Salen las que no tienen un plan">
          <select
            value={empresa?.id_empresa ?? ''}
            onChange={(e) => {
              setEmpresa(props.empresas.find((x) => x.id_empresa === Number(e.target.value)));
              elegirPlan('');
            }}
            required
          >
            <option value="">Elige una empresa</option>
            {props.empresas.map((e) => (
              <option key={e.id_empresa} value={e.id_empresa}>
                {e.nombre} · {nombreSistema(e.sistema)}
              </option>
            ))}
          </select>
        </Campo>
      )}

      {empresa && (
        <Campo
          nombre="Plan"
          ayuda={
            planes.length === 0
              ? `${nombreSistema(empresa.sistema)} todavía no tiene planes. Créalo en Planes`
              : undefined
          }
        >
          <select value={idPlan} onChange={(e) => elegirPlan(e.target.value)} required>
            <option value="">Elige un plan</option>
            {planes.map((p) => (
              <option key={p.id_plan} value={p.id_plan}>
                {p.nombre_plan} · {etiqueta(p.tipo_plan)} · {dinero(p.precio, p.moneda)}
                {p.modo_cobro === 'POR_UNIDAD' ? ' por unidad' : ''}
              </option>
            ))}
          </select>
        </Campo>
      )}

      {plan && (
        <>
          <div className="fila arriba">
            <Campo
              nombre={`Precio (${plan.moneda})`}
              ayuda={
                Number(precio) !== Number(plan.precio)
                  ? `El plan cuesta ${dinero(plan.precio, plan.moneda)}`
                  : 'El del plan. Cámbialo si tiene un trato especial'
              }
            >
              <input
                type="number"
                step="0.01"
                min="0"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                required
              />
            </Campo>
            <Campo nombre="Empieza">
              <input
                type="date"
                value={inicio}
                onChange={(e) => {
                  setInicio(e.target.value);
                  setFin('');
                }}
                required
              />
            </Campo>
          </div>
          {plan.tipo_plan === 'PERPETUO' && (
            <div className="fila arriba">
              <Campo nombre="Soporte cada (meses)" ayuda="Vacío = sin soporte">
                <input
                  type="number"
                  min={1}
                  value={soporteMeses}
                  onChange={(e) => setSoporteMeses(e.target.value)}
                  required={soportePrecio !== ''}
                />
              </Campo>
              <Campo nombre={`Precio del soporte (${plan.moneda})`}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={soportePrecio}
                  onChange={(e) => setSoportePrecio(e.target.value)}
                  required={soporteMeses !== ''}
                />
              </Campo>
            </div>
          )}
          <MasOpciones>
            {plan.tipo_plan !== 'PERPETUO' && (
              <Campo nombre="Vigente hasta" ayuda="Vacío = se calcula con la duración del plan">
                <input
                  type="date"
                  min={inicio}
                  value={fin}
                  onChange={(e) => setFin(e.target.value)}
                />
              </Campo>
            )}
            <EditorLimites sistema={plan.sistema} valor={limites} onCambio={setLimites} />
            <EditorOpciones sistema={plan.sistema} valor={opciones} onCambio={setOpciones} />
          </MasOpciones>
        </>
      )}
    </Formulario>
  );
}
