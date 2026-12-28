import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cargarAuth, guardarAuth } from './api';
import { PanelContext, type Confirmacion } from './contexto';
import type { AuthConfig } from './types';
import { BotonCerrar, Campo, Ventana } from './ui';
import { ClientesView } from './views/ClientesView';
import { ClienteView } from './views/ClienteView';
import { CobrosView } from './views/CobrosView';
import { CombosView } from './views/CombosView';
import { EmisoraView } from './views/EmisoraView';
import { EmpresasView } from './views/EmpresasView';
import { EntrarView } from './views/EntrarView';
import { EstadoCuentaView } from './views/EstadoCuentaView';
import { NuevoComboView } from './views/NuevoComboView';
import { PlanesView } from './views/PlanesView';
import { RecibosView } from './views/RecibosView';
import { SistemasView } from './views/SistemasView';
import { SuscripcionesView } from './views/SuscripcionesView';

/** soloAdmin: el back no deja entrar ahí con la clave de un sistema. */
const MENU: Array<{
  grupo: string;
  secciones: Array<{ ruta: string; nombre: string; soloAdmin?: boolean }>;
}> = [
  {
    grupo: 'Cobrar',
    secciones: [
      { ruta: 'cobros', nombre: 'Cobros' },
      { ruta: 'estado', nombre: 'Estado de cuenta' },
      { ruta: 'recibos', nombre: 'Recibos' },
    ],
  },
  {
    grupo: 'Clientes',
    secciones: [
      { ruta: 'clientes', nombre: 'Clientes', soloAdmin: true },
      { ruta: 'empresas', nombre: 'Empresas' },
      { ruta: 'suscripciones', nombre: 'Suscripciones' },
      { ruta: 'combos', nombre: 'Combos y promociones', soloAdmin: true },
    ],
  },
  {
    grupo: 'Catálogo',
    secciones: [
      { ruta: 'planes', nombre: 'Planes' },
      { ruta: 'sistemas', nombre: 'Sistemas', soloAdmin: true },
      { ruta: 'emisora', nombre: 'Datos del recibo', soloAdmin: true },
    ],
  },
];

const leerRuta = () => window.location.hash.replace(/^#\/?/, '') || 'cobros';

function Pantalla({ ruta }: { ruta: string }) {
  const [seccion, id] = ruta.split('/');
  switch (seccion) {
    case 'estado':
      return <EstadoCuentaView />;
    case 'recibos':
      return <RecibosView />;
    case 'clientes':
      return id ? <ClienteView key={id} id={Number(id)} /> : <ClientesView />;
    case 'empresas':
      return <EmpresasView />;
    case 'suscripciones':
      return <SuscripcionesView />;
    case 'combos':
      return id === 'nuevo' ? <NuevoComboView /> : <CombosView />;
    case 'planes':
      return <PlanesView />;
    case 'sistemas':
      return <SistemasView />;
    case 'emisora':
      return <EmisoraView />;
    default:
      return <CobrosView key={id ?? ''} inicial={id ? Number(id) : null} />;
  }
}

export function App() {
  const [auth, setAuth] = useState<AuthConfig>(cargarAuth);
  const [ruta, setRuta] = useState(leerRuta);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [pregunta, setPregunta] = useState<
    (Confirmacion & { responder: (r: string | null) => void }) | null
  >(null);

  useEffect(() => {
    const alCambiar = () => {
      setRuta(leerRuta());
      setMenuAbierto(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  const notificar = useCallback(
    (tipo: 'ok' | 'err', texto: string) => setMensaje({ tipo, texto }),
    [],
  );
  const confirmar = useCallback(
    (c: Confirmacion) =>
      new Promise<string | null>((resolver) =>
        setPregunta({
          ...c,
          responder: (r) => {
            setPregunta(null);
            resolver(r);
          },
        }),
      ),
    [],
  );
  const panel = useMemo(
    () => ({
      auth,
      esAdmin: !auth.sistema,
      notificar,
      confirmar,
      ir: (destino: string) => {
        window.location.hash = `/${destino}`;
      },
    }),
    [auth, notificar, confirmar],
  );

  function entrar(nueva: AuthConfig) {
    guardarAuth(nueva);
    setAuth(nueva);
  }

  const seccion = ruta.split('/')[0];

  return (
    <PanelContext.Provider value={panel}>
      {auth.apiKey ? (
        <div className="app">
          <nav className={`menu ${menuAbierto ? 'desplegado' : ''}`} aria-label="Secciones">
            <div className="menu-interior">
              <div className="marca-app">
                Suscripciones
                <button
                  type="button"
                  className="abrir-menu"
                  aria-expanded={menuAbierto}
                  onClick={() => setMenuAbierto(!menuAbierto)}
                >
                  Menú
                </button>
              </div>
              {MENU.map(({ grupo, secciones }) => (
                <div key={grupo}>
                  <h2>{grupo}</h2>
                  {secciones
                    .filter((s) => panel.esAdmin || !s.soloAdmin)
                    .map((s) => (
                      <a
                        key={s.ruta}
                        href={`#/${s.ruta}`}
                        aria-current={seccion === s.ruta ? 'page' : undefined}
                      >
                        {s.nombre}
                      </a>
                    ))}
                </div>
              ))}
              <div className="sesion">
                <strong>{auth.usuario}</strong>
                {auth.sistema && <div>Entró como {auth.sistema}</div>}
                <div>
                  <button
                    type="button"
                    className="enlace"
                    onClick={() => entrar({ ...auth, apiKey: '', sistema: '' })}
                  >
                    Cambiar clave
                  </button>
                </div>
              </div>
            </div>
          </nav>
          <main>
            <Pantalla ruta={ruta} />
          </main>
        </div>
      ) : (
        <EntrarView usuario={auth.usuario} onEntrar={entrar} />
      )}

      {pregunta && <Pregunta {...pregunta} />}
      {mensaje && <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />}
    </PanelContext.Provider>
  );
}

function Pregunta(props: Confirmacion & { responder: (r: string | null) => void }) {
  const [texto, setTexto] = useState('');
  return (
    <Ventana chica titulo={props.titulo} onCerrar={() => props.responder(null)}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          props.responder(texto.trim());
        }}
      >
        {props.texto && <p>{props.texto}</p>}
        {props.pedirTexto && (
          <Campo nombre={props.pedirTexto}>
            <input value={texto} maxLength={300} onChange={(e) => setTexto(e.target.value)} />
          </Campo>
        )}
        <div className="fila">
          <button type="submit" className="principal">
            {props.boton}
          </button>
          <button type="button" onClick={() => props.responder(null)}>
            Volver
          </button>
        </div>
      </form>
    </Ventana>
  );
}

/** Popover: es lo único que se ve por encima de una ventana abierta. */
function Mensaje(props: { tipo: 'ok' | 'err'; texto: string; onCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = useRef(props.onCerrar);
  cerrar.current = props.onCerrar;
  useEffect(() => {
    const caja = ref.current;
    caja?.hidePopover();
    caja?.showPopover();
    const reloj = setTimeout(() => cerrar.current(), props.tipo === 'ok' ? 5000 : 10000);
    return () => clearTimeout(reloj);
  }, [props.tipo, props.texto]);
  return (
    <div ref={ref} popover="manual" className={`mensaje ${props.tipo}`} role="alert">
      <span>{props.texto}</span>
      <BotonCerrar onClick={props.onCerrar} />
    </div>
  );
}
