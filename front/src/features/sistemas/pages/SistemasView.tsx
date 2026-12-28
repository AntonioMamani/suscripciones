import { useState } from 'react';
import { apiRequest, limpiarVacios } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario, MasOpciones, Tabla, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import type { Sistema } from '../types';

export function SistemasView() {
  const { confirmar } = usePanel();
  const { enviar } = useEnviar();
  const [creando, setCreando] = useState(false);
  const [clave, setClave] = useState<{ codigo: string; clave: string } | null>(null);
  const { datos, error, recargar } = useDatos((auth) =>
    apiRequest<Sistema[]>(auth, 'GET', '/sistemas').then((r) => r.data ?? []),
  );

  async function alternar(s: Sistema) {
    if (s.esta_activo) {
      const si = await confirmar({
        titulo: `Cortar el acceso de ${s.nombre}`,
        texto: 'Su clave deja de funcionar y no podrá consultar nada hasta que lo reactives.',
        boton: 'Cortar acceso',
      });
      if (si === null) return;
    }
    if (await enviar('PATCH', `/sistemas/${s.codigo}`, { esta_activo: !s.esta_activo }))
      await recargar();
  }

  async function generar(s: Sistema) {
    const si = await confirmar({
      titulo: `Nueva clave para ${s.nombre}`,
      texto:
        'Si ya tenía una clave, deja de funcionar al instante y habrá que cambiarla en ese sistema.',
      boton: 'Generar clave',
    });
    if (si === null) return;
    const res = await enviar<{ codigo: string; clave: string }>(
      'POST',
      `/sistemas/${s.codigo}/clave`,
    );
    if (res?.data) setClave(res.data);
  }

  return (
    <>
      <Cabecera titulo="Sistemas" detalle="Los programas que vendes y consultan sus cobros aquí.">
        <button type="button" className="principal" onClick={() => setCreando(true)}>
          Nuevo sistema
        </button>
      </Cabecera>
      <section className="caja" aria-label="Lista de sistemas">
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={datos?.length === 0 && 'Todavía no hay sistemas.'}
        >
          <Tabla columnas={['Sistema', 'Acceso', '']}>
            {datos?.map((s) => (
              <tr key={s.codigo}>
                <th scope="row">
                  {s.nombre}
                  <small>Código {s.codigo}</small>
                </th>
                <td>
                  <span className={`marca ${s.esta_activo ? 'bien' : ''}`}>
                    {s.esta_activo ? 'Activo' : 'Cortado'}
                  </span>
                </td>
                <td className="derecha">
                  <div className="fila">
                    <button type="button" className="corto" onClick={() => generar(s)}>
                      Generar clave
                    </button>
                    <button
                      type="button"
                      className={`corto ${s.esta_activo ? 'peligro' : 'enlace'}`}
                      onClick={() => alternar(s)}
                    >
                      {s.esta_activo ? 'Cortar acceso' : 'Reactivar'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>
      {creando && (
        <NuevoSistema
          onCerrar={() => setCreando(false)}
          onCreado={() => {
            setCreando(false);
            void recargar();
          }}
        />
      )}
      {clave && <ClaveNueva {...clave} onCerrar={() => setClave(null)} />}
    </>
  );
}

function NuevoSistema(props: { onCerrar: () => void; onCreado: () => void }) {
  const { enviar, enviando } = useEnviar();
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [url, setUrl] = useState('');

  async function crear() {
    if (await enviar('POST', '/sistemas', limpiarVacios({ codigo, nombre, url_api: url })))
      props.onCreado();
  }

  return (
    <Ventana titulo="Nuevo sistema" onCerrar={props.onCerrar}>
      <Formulario
        onEnviar={crear}
        enviando={enviando}
        boton="Crear sistema"
        onCancelar={props.onCerrar}
      >
        <Campo nombre="Nombre">
          <input
            maxLength={150}
            placeholder="Inventarios y ventas"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoFocus
            required
          />
        </Campo>
        <Campo nombre="Código" ayuda="Corto, sin espacios. Después no se puede cambiar">
          <input
            maxLength={50}
            placeholder="INVENTARIO"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/\s/g, '_'))}
            required
          />
        </Campo>
        <MasOpciones>
          <Campo nombre="Dirección de su API" ayuda="Hoy no se usa: puedes dejarla vacía">
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
          </Campo>
        </MasOpciones>
      </Formulario>
    </Ventana>
  );
}

function ClaveNueva(props: { codigo: string; clave: string; onCerrar: () => void }) {
  const { notificar } = usePanel();
  async function copiar() {
    try {
      await navigator.clipboard.writeText(props.clave);
      notificar('ok', 'Clave copiada');
    } catch {
      notificar('err', 'No se pudo copiar: selecciónala y cópiala a mano');
    }
  }
  return (
    <Ventana chica titulo={`Clave de ${props.codigo}`} onCerrar={props.onCerrar}>
      <div className="formulario">
        <p>Guárdala ahora: no se vuelve a mostrar.</p>
        <div className="clave">{props.clave}</div>
        <div className="fila">
          <button type="button" className="principal" onClick={copiar}>
            Copiar
          </button>
          <button type="button" onClick={props.onCerrar}>
            Ya la guardé
          </button>
        </div>
      </div>
    </Ventana>
  );
}
