import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { debe, estaVencido } from './formato';
import type { Periodo } from './types';

export function Cabecera(props: { titulo: string; detalle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="cabecera">
      <div>
        <h1>{props.titulo}</h1>
        {props.detalle && <div className="suave">{props.detalle}</div>}
      </div>
      {props.children && <div className="fila">{props.children}</div>}
    </header>
  );
}

/** Ventana lateral. Usa <dialog>: Esc la cierra y el foco se queda dentro. */
export function Ventana(props: {
  titulo: string;
  /** Centrada y pequeña, para preguntas cortas. */
  chica?: boolean;
  onCerrar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) {
      dialogo.showModal();
      // Sin esto el foco cae en la ✕. Al primer campo, o a la ventana si solo pregunta algo.
      (dialogo.querySelector<HTMLElement>('input, select') ?? dialogo).focus();
    }
    return () => dialogo?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className={props.chica ? 'ventana chica' : 'ventana'}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        props.onCerrar();
      }}
    >
      <div className="ventana-titulo">
        <h2 id={id}>{props.titulo}</h2>
        <BotonCerrar onClick={props.onCerrar} />
      </div>
      {props.children}
    </dialog>
  );
}

export function BotonCerrar({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="cerrar" aria-label="Cerrar" onClick={onClick}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 3l10 10M13 3L3 13" />
      </svg>
    </button>
  );
}

export function Formulario(props: {
  onEnviar: () => void;
  enviando: boolean;
  boton: string;
  onCancelar?: () => void;
  children: ReactNode;
}) {
  function alEnviar(e: FormEvent) {
    e.preventDefault();
    props.onEnviar();
  }
  return (
    <form className="formulario" onSubmit={alEnviar}>
      {props.children}
      <div className="fila">
        <button type="submit" className="principal" disabled={props.enviando}>
          {props.enviando ? 'Guardando…' : props.boton}
        </button>
        {props.onCancelar && (
          <button type="button" onClick={props.onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

export function Campo(props: { nombre: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <label className="campo">
      <span>{props.nombre}</span>
      {props.children}
      {props.ayuda && <small>{props.ayuda}</small>}
    </label>
  );
}

/** Pocas opciones a la vista en vez de una lista desplegable. */
export function Opciones<T extends string>(props: {
  nombre: string;
  valor: T;
  opciones: Array<[T, string]>;
  onCambio: (valor: T) => void;
}) {
  return (
    <div role="group" aria-label={props.nombre} className="opciones">
      {props.opciones.map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={props.valor === valor}
          onClick={() => props.onCambio(valor)}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

export function MasOpciones({ children, abierto }: { children: ReactNode; abierto?: boolean }) {
  return (
    <details className="mas" open={abierto || undefined}>
      <summary>Más opciones</summary>
      <div className="formulario">{children}</div>
    </details>
  );
}

export function EstadoCobro({ periodo }: { periodo: Periodo }) {
  if (periodo.estado === 'ANULADO') return <span className="marca">Anulado</span>;
  if (estaVencido(periodo)) return <span className="marca mal">Vencido</span>;
  if (!debe(periodo)) return <span className="marca bien">Pagado</span>;
  return (
    <span className="marca falta">
      {Number(periodo.monto_pagado_acumulado) > 0 ? 'Pagó una parte' : 'Por cobrar'}
    </span>
  );
}

/** Muestra carga, error o vacío; si hay datos, el contenido. */
export function Contenido(props: {
  error: string;
  cargando: boolean;
  vacio?: ReactNode;
  onReintentar: () => void;
  children: ReactNode;
}) {
  if (props.error)
    return (
      <div className="aviso mal" role="alert">
        <span>No se pudo cargar: {props.error}</span>
        <button type="button" onClick={props.onReintentar}>
          Reintentar
        </button>
      </div>
    );
  if (props.cargando) return <p className="vacio">Cargando…</p>;
  if (props.vacio) return <div className="vacio">{props.vacio}</div>;
  return props.children;
}

export function Tabla(props: { columnas: Array<string | [string, 'derecha']>; children: ReactNode }) {
  return (
    <div className="tabla">
      <table>
        <thead>
          <tr>
            {props.columnas.map((c, i) => {
              const [texto, lado] = Array.isArray(c) ? c : [c, undefined];
              return (
                <th key={i} scope="col" className={lado}>
                  {texto || <span className="oculto">Acciones</span>}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{props.children}</tbody>
      </table>
    </div>
  );
}
