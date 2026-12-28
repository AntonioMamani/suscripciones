import { useState } from 'react';
import type { Empresa } from '@/features/empresas';
import { apiRequest, queryString, traerTodo } from '@/shared/api/client';
import { Incluye } from '@/shared/components/EditorCaracteristicas';
import { Cabecera, Campo, Contenido, Tabla } from '@/shared/components/ui';
import { useDatos } from '@/shared/context/PanelContext';
import { dinero, etiqueta, fecha, nombrePeriodo, nombreSistema } from '@/shared/lib/formato';
import type { EstadoCuenta } from '../types';

const NIVEL: Record<EstadoCuenta['nivel'], [string, string]> = {
  AL_DIA: ['bien', 'Al día'],
  POR_VENCER: ['falta', 'Debe, pero está a tiempo'],
  EN_MORA: ['mal', 'En mora'],
};

export function EstadoCuentaView() {
  const [id, setId] = useState('');
  const { datos, error, recargar } = useDatos((auth) => traerTodo<Empresa>(auth, '/empresas'));
  const empresa = datos?.find((e) => e.id_empresa === Number(id));
  return (
    <>
      <Cabecera
        titulo="Estado de cuenta"
        detalle="Lo mismo que ve cada sistema cuando pregunta por una empresa."
      />
      <Contenido
        error={error}
        cargando={!datos}
        onReintentar={recargar}
        vacio={datos?.length === 0 && 'Todavía no hay empresas registradas.'}
      >
        <div style={{ maxWidth: 480 }}>
          <Campo nombre="Empresa">
            <select value={id} onChange={(e) => setId(e.target.value)}>
              <option value="">Elige una empresa</option>
              {datos?.map((e) => (
                <option key={e.id_empresa} value={e.id_empresa}>
                  {e.nombre} · {nombreSistema(e.sistema)}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        {empresa && <Resultado key={empresa.id_empresa} empresa={empresa} />}
      </Contenido>
    </>
  );
}

function Resultado({ empresa }: { empresa: Empresa }) {
  const { datos, error, recargar } = useDatos((auth) =>
    apiRequest<EstadoCuenta>(
      auth,
      'GET',
      `/estado-cuenta${queryString({ sistema: empresa.sistema, id_externo: empresa.id_externo })}`,
    ).then((r) => r.data),
  );
  if (!datos)
    return (
      <Contenido error={error} cargando onReintentar={recargar}>
        {null}
      </Contenido>
    );
  const [clase, texto] = NIVEL[datos.nivel];
  const s = datos.suscripcion;
  return (
    <>
      <section className="resumen">
        <div>
          <div className="suave">Debe en total</div>
          <div className="cifra grande">{dinero(datos.saldo_pendiente_total, datos.moneda)}</div>
        </div>
        <div>
          <div className="suave">Ya vencido</div>
          <div className={`cifra ${datos.monto_vencido ? 'alerta' : ''}`}>
            {dinero(datos.monto_vencido, datos.moneda)}
          </div>
          {datos.dias_mora > 0 && <small>{datos.dias_mora} días de atraso</small>}
        </div>
        <span className={`marca ${clase}`}>{texto}</span>
      </section>

      <section className="caja relleno">
        <h2>Plan</h2>
        {s ? (
          <div>
            <p>
              {s.nombre_plan}, {etiqueta(s.tipo_plan).toLowerCase()}.{' '}
              {s.fecha_fin ? `Vigente hasta ${fecha(s.fecha_fin)}.` : 'No vence.'}
            </p>
            <p>
              Incluye: <Incluye limites={s.limites} opciones={s.opciones} />
            </p>
          </div>
        ) : (
          <p className="suave">No tiene un plan contratado.</p>
        )}
      </section>

      <section className="caja">
        <h2>Lo que falta pagar</h2>
        {datos.periodos_pendientes.length === 0 ? (
          <p className="vacio">No debe nada.</p>
        ) : (
          <Tabla columnas={['Cobro', 'Vence', ['Falta', 'derecha'], '']}>
            {datos.periodos_pendientes.map((p) => (
              <tr key={p.id_periodo}>
                <th scope="row">{nombrePendiente(p)}</th>
                <td>
                  {fecha(p.fecha_vencimiento)}{' '}
                  {p.estado === 'VENCIDO' && <span className="marca mal">Vencido</span>}
                </td>
                <td className="derecha corto">
                  <strong>{dinero(p.saldo_pendiente, p.moneda)}</strong>
                </td>
                <td className="derecha">
                  <a className="boton" href={`#/cobros/${p.id_periodo}`}>
                    Ver cobro
                  </a>
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </section>
    </>
  );
}

/** Este endpoint no manda las fechas sueltas, solo el texto "01/01/2027 - 01/02/2027". */
function nombrePendiente(p: EstadoCuenta['periodos_pendientes'][number]): string {
  const fechas = p.periodo_label.match(/(\d{2})\/(\d{2})\/(\d{4})/g);
  if (!fechas || fechas.length < 2) return p.periodo_label;
  const [inicio, fin] = fechas.map((f) => f.split('/').reverse().join('-'));
  return nombrePeriodo({
    tipo_cargo: p.tipo_cargo,
    fecha_inicio_periodo: inicio,
    fecha_fin_periodo: fin,
  });
}
