import { useState } from 'react';
import type { PlanSuscripcion } from '@/features/suscripciones';
import { limpiarVacios, traerTodo } from '@/shared/api/client';
import { Campo, Contenido, Formulario, MasOpciones, Opciones, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar } from '@/shared/context/PanelContext';
import {
  dinero,
  etiqueta,
  nombreCaracteristica,
  nombrePeriodo,
  nombreSuscripcion,
  soloFecha,
} from '@/shared/lib/formato';
import type { Periodo, TipoCargo } from '../types';

interface Props {
  periodos: Periodo[];
  onCerrar: () => void;
  onCreado: (id: number) => void;
}

export function NuevoCobro({ periodos, onCerrar, onCreado }: Props) {
  const { datos, error, recargar } = useDatos((auth) =>
    traerTodo<PlanSuscripcion>(auth, '/planes-suscripcion'),
  );
  return (
    <Ventana titulo="Crear cobro" onCerrar={onCerrar}>
      <Contenido
        error={error}
        cargando={!datos}
        onReintentar={recargar}
        vacio={datos?.length === 0 && 'Ninguna empresa tiene un plan contratado todavía.'}
      >
        <Datos suscripciones={datos ?? []} periodos={periodos} onCreado={onCreado} />
      </Contenido>
    </Ventana>
  );
}

function tiposDe(s: PlanSuscripcion): TipoCargo[] {
  if (s.plan?.tipo_plan !== 'PERPETUO') return [(s.plan?.tipo_plan ?? 'MENSUAL') as TipoCargo];
  return s.soporte_cada_meses ? ['LICENCIA', 'SOPORTE'] : ['LICENCIA'];
}

/** El siguiente cobro empieza donde terminó el último del mismo tipo. */
function siguienteInicio(s: PlanSuscripcion, tipo: TipoCargo, periodos: Periodo[]): string {
  const fines = periodos
    .filter((p) => p.id_plan_suscripcion === s.id_plan_suscripcion && p.tipo_cargo === tipo)
    .map((p) => soloFecha(p.fecha_fin_periodo))
    .sort();
  return fines[fines.length - 1] || soloFecha(s.fecha_inicio);
}

function Datos(props: {
  suscripciones: PlanSuscripcion[];
  periodos: Periodo[];
  onCreado: (id: number) => void;
}) {
  const { enviar, enviando } = useEnviar();
  const [id, setId] = useState('');
  const [tipo, setTipo] = useState<TipoCargo>('MENSUAL');
  const [inicio, setInicio] = useState('');
  const [unidades, setUnidades] = useState('');
  const [precio, setPrecio] = useState('');
  const [nota, setNota] = useState('');
  const s = props.suscripciones.find((x) => x.id_plan_suscripcion === Number(id));
  const porUnidad = s?.plan?.modo_cobro === 'POR_UNIDAD' && ['MENSUAL', 'ANUAL'].includes(tipo);
  const normal = tipo === 'SOPORTE' ? s?.precio_soporte : s?.precio_final_acordado;

  function elegirTipo(sus: PlanSuscripcion, nuevo: TipoCargo) {
    setTipo(nuevo);
    setInicio(siguienteInicio(sus, nuevo, props.periodos));
  }

  function elegir(valor: string) {
    setId(valor);
    const sus = props.suscripciones.find((x) => x.id_plan_suscripcion === Number(valor));
    if (sus) elegirTipo(sus, tiposDe(sus)[0]);
  }

  async function crear() {
    const res = await enviar<Periodo>(
      'POST',
      '/periodos',
      limpiarVacios({
        id_plan_suscripcion: Number(id),
        tipo_cargo: tipo,
        fecha_inicio_periodo: inicio,
        cantidad_unidades: porUnidad ? Number(unidades) : undefined,
        precio_unitario: precio === '' ? undefined : Number(precio),
        observaciones: nota,
      }),
    );
    if (res?.data) props.onCreado(res.data.id_periodo);
  }

  return (
    <Formulario onEnviar={crear} enviando={enviando} boton="Crear cobro">
      <Campo nombre="¿A quién?">
        <select value={id} onChange={(e) => elegir(e.target.value)} required>
          <option value="">Elige una empresa</option>
          {props.suscripciones.map((x) => (
            <option key={x.id_plan_suscripcion} value={x.id_plan_suscripcion}>
              {nombreSuscripcion(x)}
            </option>
          ))}
        </select>
      </Campo>
      {s && (
        <>
          {tiposDe(s).length > 1 && (
            <fieldset>
              <legend>¿Qué se cobra?</legend>
              <Opciones
                nombre="¿Qué se cobra?"
                valor={tipo}
                onCambio={(t) => elegirTipo(s, t)}
                opciones={tiposDe(s).map((t) => [t, etiqueta(t)])}
              />
            </fieldset>
          )}
          <Campo
            nombre="Desde"
            ayuda={
              tipo === 'MENSUAL' && inicio
                ? `Cobro de ${nombrePeriodo({
                    tipo_cargo: tipo,
                    fecha_inicio_periodo: inicio,
                    fecha_fin_periodo: null,
                  })
                    .replace(' al —', '')
                    .toLowerCase()}. Es el que sigue al último creado`
                : undefined
            }
          >
            <input
              type="date"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              required
            />
          </Campo>
          {porUnidad && (
            <Campo
              nombre={`Cantidad de ${nombreCaracteristica(s.plan?.recurso_cobro ?? 'unidades').toLowerCase()}`}
            >
              <input
                type="number"
                min={1}
                value={unidades}
                onChange={(e) => setUnidades(e.target.value)}
                required
              />
            </Campo>
          )}
          <div className="aviso">
            <span>
              Precio: <strong>{dinero(precio || normal, s.plan?.moneda)}</strong>
              {porUnidad && ' por cada uno'}. Si tiene un combo o promoción, el descuento se aplica
              solo.
            </span>
          </div>
          <MasOpciones>
            <Campo nombre="Otro precio, solo para este cobro">
              <input
                type="number"
                step="0.01"
                min="0"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
              />
            </Campo>
            <Campo nombre="Nota">
              <input maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
            </Campo>
          </MasOpciones>
        </>
      )}
    </Formulario>
  );
}
