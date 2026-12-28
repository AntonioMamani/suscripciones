import { useState } from 'react';
import { CARACTERISTICAS } from '../caracteristicas';
import { nombreCaracteristica } from '../formato';
import { Campo } from '../ui';

interface Props<T> {
  sistema: string;
  valor: Record<string, T>;
  onCambio: (valor: Record<string, T>) => void;
}

export function EditorLimites({ sistema, valor, onCambio }: Props<number>) {
  const nombres = CARACTERISTICAS[sistema]?.limites;
  const claves = [...new Set([...(nombres ?? []), ...Object.keys(valor)])];

  function cambiar(clave: string, texto: string) {
    const nuevo = { ...valor };
    if (texto === '') delete nuevo[clave];
    else nuevo[clave] = Number(texto);
    onCambio(nuevo);
  }

  return (
    <fieldset>
      <legend>Límites</legend>
      <small>Cuánto puede tener como máximo. Vacío = sin límite.</small>
      <div className="fila arriba">
        {claves.map((c) => (
          <Campo key={c} nombre={nombreCaracteristica(c)}>
            <input
              type="number"
              min={0}
              step={1}
              placeholder="Sin límite"
              value={valor[c] ?? ''}
              onChange={(e) => cambiar(c, e.target.value)}
            />
          </Campo>
        ))}
      </div>
      {!nombres && (
        <NombreNuevo
          texto="Agregar límite"
          onAgregar={(c) => onCambio({ ...valor, [c]: valor[c] ?? 1 })}
        />
      )}
    </fieldset>
  );
}

export function EditorOpciones({ sistema, valor, onCambio }: Props<boolean>) {
  const nombres = CARACTERISTICAS[sistema]?.opciones;
  const claves = [...new Set([...(nombres ?? []), ...Object.keys(valor)])];
  return (
    <fieldset>
      <legend>Funciones incluidas</legend>
      {claves.map((c) => (
        <label key={c} className="casilla">
          <input
            type="checkbox"
            checked={valor[c] ?? false}
            onChange={(e) => onCambio({ ...valor, [c]: e.target.checked })}
          />
          {nombreCaracteristica(c)}
        </label>
      ))}
      {!nombres && (
        <NombreNuevo
          texto="Agregar función"
          onAgregar={(c) => onCambio({ ...valor, [c]: true })}
        />
      )}
    </fieldset>
  );
}

/** Para sistemas sin lista propia, como Planner: el back acepta cualquier nombre. */
function NombreNuevo(props: { texto: string; onAgregar: (clave: string) => void }) {
  const [nombre, setNombre] = useState('');
  const clave = nombre.trim().toLowerCase().replace(/\s+/g, '_');
  return (
    <div className="fila" style={{ marginTop: 8 }}>
      <Campo nombre="Nombre" ayuda="Tiene que ser el mismo que usa ese sistema">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </Campo>
      <button
        type="button"
        disabled={!clave}
        onClick={() => {
          props.onAgregar(clave);
          setNombre('');
        }}
      >
        {props.texto}
      </button>
    </div>
  );
}
