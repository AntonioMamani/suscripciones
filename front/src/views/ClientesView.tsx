import { useState } from 'react';
import { traerTodo } from '../api';
import { useDatos, usePanel } from '../contexto';
import { nombreSistema, sumarDinero } from '../formato';
import type { Cliente, Periodo } from '../types';
import { Cabecera, Contenido, Tabla } from '../ui';
import { FormCliente } from './FormCliente';

export function ClientesView() {
  const { ir } = usePanel();
  const [creando, setCreando] = useState(false);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [clientes, periodos] = await Promise.all([
      traerTodo<Cliente>(auth, '/clientes'),
      traerTodo<Periodo>(auth, '/periodos'),
    ]);
    return { clientes, periodos };
  });

  return (
    <>
      <Cabecera titulo="Clientes" detalle="Quién paga. Un cliente puede usar varios sistemas.">
        <button type="button" className="principal" onClick={() => setCreando(true)}>
          Nuevo cliente
        </button>
      </Cabecera>
      <section className="caja" aria-label="Lista de clientes">
        <Contenido
          error={error}
          cargando={!datos}
          onReintentar={recargar}
          vacio={datos?.clientes.length === 0 && 'Todavía no hay clientes.'}
        >
          <Tabla columnas={['Cliente', 'Sistemas que usa', 'Contacto', ['Debe', 'derecha'], '']}>
            {datos?.clientes.map((c) => (
              <tr key={c.id_cliente}>
                <th scope="row">
                  {c.nombre}
                  {c.nit && <small>NIT {c.nit}</small>}
                </th>
                <td>
                  {[...new Set(c.empresas?.map((e) => nombreSistema(e.sistema)))].join(', ') || (
                    <span className="suave">Ninguno todavía</span>
                  )}
                </td>
                <td>{[c.telefono, c.correo].filter(Boolean).join(' · ') || '—'}</td>
                <td className="derecha corto">
                  <strong>
                    {sumarDinero(
                      datos.periodos
                        .filter((p) => p.plan_suscripcion?.empresa?.id_cliente === c.id_cliente)
                        .map((p) => ({ monto: p.saldo_pendiente, moneda: p.moneda })),
                    )}
                  </strong>
                </td>
                <td className="derecha">
                  <a
                    className="boton"
                    href={`#/clientes/${c.id_cliente}`}
                    aria-label={`Ver a ${c.nombre}`}
                  >
                    Ver
                  </a>
                </td>
              </tr>
            ))}
          </Tabla>
        </Contenido>
      </section>
      {creando && (
        <FormCliente
          onCerrar={() => setCreando(false)}
          onGuardado={(c) => ir(`clientes/${c.id_cliente}`)}
        />
      )}
    </>
  );
}
