import { useState } from 'react';
import type { Cliente } from '@/features/clientes';
import type { Sistema } from '@/features/sistemas';
import { apiRequest, traerTodo } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario, Tabla, Ventana } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import { nombreSistema } from '@/shared/lib/formato';
import type { Empresa } from '../types';

export function EmpresasView() {
  const { esAdmin } = usePanel();
  const [ventana, setVentana] = useState<Empresa | 'nueva' | null>(null);
  const [sistema, setSistema] = useState('');
  const { datos, error, recargar } = useDatos(async (auth) => {
    // Con la clave de un sistema no se pueden ver clientes ni otros sistemas.
    const admin = !auth.sistema;
    const [empresas, clientes, sistemas] = await Promise.all([
      traerTodo<Empresa>(auth, '/empresas'),
      admin ? traerTodo<Cliente>(auth, '/clientes') : [],
      admin ? apiRequest<Sistema[]>(auth, 'GET', '/sistemas').then((r) => r.data ?? []) : [],
    ]);
    return { empresas, clientes, codigos: admin ? sistemas.map((s) => s.codigo) : [auth.sistema] };
  });
  const filas = datos?.empresas.filter((e) => !sistema || e.sistema === sistema) ?? [];

  return (
    <>
      <Cabecera titulo="Empresas" detalle="La cuenta de cada cliente dentro de un sistema.">
        <button
          type="button"
          className="principal"
          disabled={!datos}
          onClick={() => setVentana('nueva')}
        >
          Registrar empresa
        </button>
      </Cabecera>
      <section className="caja" aria-label="Lista de empresas">
        {datos && datos.codigos.length > 1 && (
          <div className="filtros">
            <select
              aria-label="Sistema"
              value={sistema}
              onChange={(e) => setSistema(e.target.value)}
            >
              <option value="">Todos los sistemas</option>
              {datos.codigos.map((c) => (
                <option key={c} value={c}>
                  {nombreSistema(c)}
                </option>
              ))}
            </select>
          </div>
        )}
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={filas.length === 0 && 'No hay empresas registradas aquí.'}
        >
          <Tabla columnas={['Empresa', 'Sistema', ...(esAdmin ? ['Cliente'] : []), 'Contacto', '']}>
            {filas.map((e) => (
              <tr key={e.id_empresa}>
                <th scope="row">
                  {e.nombre}
                  {e.nit && <small>NIT {e.nit}</small>}
                </th>
                <td>
                  {nombreSistema(e.sistema)}
                  <small>ID {e.id_externo}</small>
                </td>
                {esAdmin && (
                  <td>
                    {e.id_cliente ? (
                      <a href={`#/clientes/${e.id_cliente}`}>
                        {datos?.clientes.find((c) => c.id_cliente === e.id_cliente)?.nombre ??
                          'Ver cliente'}
                      </a>
                    ) : (
                      <span className="suave">Sin cliente</span>
                    )}
                  </td>
                )}
                <td>{[e.telefono, e.correo].filter(Boolean).join(' · ') || '—'}</td>
                <td className="derecha">
                  <button
                    type="button"
                    aria-label={`Editar ${e.nombre}, ${nombreSistema(e.sistema)}`}
                    onClick={() => setVentana(e)}
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>
      {ventana && datos && (
        <FormEmpresa
          empresa={ventana === 'nueva' ? undefined : ventana}
          clientes={datos.clientes}
          codigos={datos.codigos}
          existentes={datos.empresas}
          onCerrar={() => setVentana(null)}
          onCambio={recargar}
        />
      )}
    </>
  );
}

function FormEmpresa(props: {
  empresa?: Empresa;
  clientes: Cliente[];
  codigos: string[];
  existentes: Empresa[];
  onCerrar: () => void;
  onCambio: () => Promise<void>;
}) {
  const { empresa } = props;
  const { notificar } = usePanel();
  const { enviar, enviando } = useEnviar();
  const [sistema, setSistema] = useState(empresa?.sistema ?? props.codigos[0] ?? '');
  const [idExterno, setIdExterno] = useState(empresa?.id_externo ?? '');
  const [nombre, setNombre] = useState(empresa?.nombre ?? '');
  const [cliente, setCliente] = useState(String(empresa?.id_cliente ?? ''));
  const [nit, setNit] = useState(empresa?.nit ?? '');
  const [telefono, setTelefono] = useState(empresa?.telefono ?? '');
  const [correo, setCorreo] = useState(empresa?.correo ?? '');

  async function guardar() {
    const id_externo = idExterno.trim();
    // El back actualiza si ya existe: sin este aviso, "registrar" pisaría los datos de otra.
    const repetida = props.existentes.find(
      (e) => e.sistema === sistema && e.id_externo === id_externo,
    );
    if (!empresa && repetida) {
      notificar('err', `Ese ID ya es de ${repetida.nombre}. Para cambiarla, usa Editar`);
      return;
    }
    const res = await enviar('POST', '/empresas', {
      sistema,
      id_externo,
      nombre: nombre.trim(),
      nit: nit.trim() || null,
      telefono: telefono.trim() || null,
      correo: correo.trim() || null,
    });
    if (!res) return;
    if (cliente && Number(cliente) !== empresa?.id_cliente)
      await enviar('POST', `/clientes/${cliente}/empresas`, { sistema, id_externo });
    props.onCerrar();
    await props.onCambio();
  }

  return (
    <Ventana titulo={empresa ? 'Editar empresa' : 'Registrar empresa'} onCerrar={props.onCerrar}>
      <Formulario
        onEnviar={guardar}
        enviando={enviando}
        boton={empresa ? 'Guardar' : 'Registrar'}
        onCancelar={props.onCerrar}
      >
        <div className="fila arriba">
          <Campo nombre="Sistema">
            <select
              value={sistema}
              onChange={(e) => setSistema(e.target.value)}
              disabled={!!empresa}
              required
            >
              {props.codigos.map((c) => (
                <option key={c} value={c}>
                  {nombreSistema(c)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            nombre="ID en ese sistema"
            ayuda={empresa ? undefined : 'El número que tiene allá'}
          >
            <input
              maxLength={100}
              value={idExterno}
              onChange={(e) => setIdExterno(e.target.value)}
              disabled={!!empresa}
              required
            />
          </Campo>
        </div>
        <Campo nombre="Nombre">
          <input
            maxLength={200}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </Campo>
        {props.clientes.length > 0 && (
          <Campo nombre="Cliente" ayuda="Quién paga por esta empresa">
            <select value={cliente} onChange={(e) => setCliente(e.target.value)}>
              {!empresa?.id_cliente && <option value="">Sin cliente por ahora</option>}
              {props.clientes.map((c) => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo nombre="NIT">
          <input
            maxLength={50}
            placeholder="Opcional"
            value={nit}
            onChange={(e) => setNit(e.target.value)}
          />
        </Campo>
        <div className="fila arriba">
          <Campo nombre="Teléfono">
            <input
              maxLength={50}
              placeholder="Opcional"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </Campo>
          <Campo nombre="Correo">
            <input
              type="email"
              placeholder="Opcional"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
            />
          </Campo>
        </div>
      </Formulario>
    </Ventana>
  );
}
