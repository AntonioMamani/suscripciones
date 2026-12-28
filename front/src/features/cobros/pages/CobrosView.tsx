import { useState } from 'react';
import { traerTodo } from '@/shared/api/client';
import { Cabecera, Contenido, Opciones, Tabla } from '@/shared/components/ui';
import { useDatos, usePanel } from '@/shared/context/PanelContext';
import {
  debe,
  dinero,
  estaVencido,
  fecha,
  nombrePeriodo,
  nombreSistema,
  sumarDinero,
} from '@/shared/lib/formato';
import { DetalleCobro } from '../components/DetalleCobro';
import { EstadoCobro } from '../components/EstadoCobro';
import { NuevoCobro } from '../components/NuevoCobro';
import type { Periodo } from '../types';

type Filtro = 'debe' | 'vencido' | 'pagado' | 'todos' | 'anulado';

const PASA: Record<Filtro, (p: Periodo) => boolean> = {
  debe,
  vencido: estaVencido,
  pagado: (p) => p.estado !== 'ANULADO' && !debe(p),
  todos: (p) => p.estado !== 'ANULADO',
  anulado: (p) => p.estado === 'ANULADO',
};

export function CobrosView({ inicial }: { inicial: number | null }) {
  const { esAdmin } = usePanel();
  const [filtro, setFiltro] = useState<Filtro>(inicial ? 'todos' : 'debe');
  const [sistema, setSistema] = useState('');
  const [buscar, setBuscar] = useState('');
  const [elegido, setElegido] = useState(inicial);
  const [creando, setCreando] = useState(false);
  const { datos, error, recargar } = useDatos(async (auth) => {
    const [vigentes, anulados] = await Promise.all([
      traerTodo<Periodo>(auth, '/periodos'),
      traerTodo<Periodo>(auth, '/periodos', { estado: 'ANULADO' }),
    ]);
    return [...vigentes, ...anulados];
  });

  const todos = datos ?? [];
  const vigentes = todos.filter(PASA.todos);
  const texto = buscar.trim().toLowerCase();
  const filas = todos
    .filter(PASA[filtro])
    .filter((p) => !sistema || p.plan_suscripcion?.empresa?.sistema === sistema)
    .filter((p) => !texto || p.plan_suscripcion?.empresa?.nombre.toLowerCase().includes(texto))
    .sort((a, b) => {
      const orden = (a.fecha_vencimiento ?? '').localeCompare(b.fecha_vencimiento ?? '');
      // Lo que se debe, por urgencia; lo demás, lo más reciente primero.
      return filtro === 'debe' || filtro === 'vencido' ? orden : -orden;
    });
  const sistemas = [...new Set(todos.map((p) => p.plan_suscripcion?.empresa?.sistema ?? ''))];
  const abierto = todos.find((p) => p.id_periodo === elegido);
  const vencidos = vigentes.filter(estaVencido);
  const saldos = (l: Periodo[]) =>
    sumarDinero(l.map((p) => ({ monto: p.saldo_pendiente, moneda: p.moneda })));

  return (
    <>
      <Cabecera titulo="Cobros">
        {esAdmin && (
          <button type="button" onClick={() => setCreando(true)}>
            Crear cobro
          </button>
        )}
      </Cabecera>

      {datos && (
        <section className="resumen" aria-label="Resumen">
          <div>
            <div className="suave">Por cobrar</div>
            <div className="cifra grande">{saldos(vigentes)}</div>
          </div>
          <div>
            <div className="suave">De eso, ya vencido</div>
            <div className={`cifra ${vencidos.length ? 'alerta' : ''}`}>{saldos(vencidos)}</div>
          </div>
          <div>
            <div className="suave">Cobrado</div>
            <div className="cifra">
              {sumarDinero(
                vigentes.map((p) => ({ monto: p.monto_pagado_acumulado, moneda: p.moneda })),
              )}
            </div>
          </div>
        </section>
      )}

      <div className={`con-detalle ${abierto ? 'abierto' : ''}`}>
        <section className="caja" aria-label="Lista de cobros">
          <div className="filtros">
            <Opciones
              nombre="Estado"
              valor={filtro}
              onCambio={setFiltro}
              opciones={[
                ['debe', 'Por cobrar'],
                ['vencido', 'Vencidos'],
                ['pagado', 'Pagados'],
                ['todos', 'Todos'],
                ['anulado', 'Anulados'],
              ]}
            />
            <div className="fila">
              <input
                type="search"
                aria-label="Buscar empresa"
                placeholder="Buscar empresa"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
              />
              <select
                aria-label="Sistema"
                value={sistema}
                onChange={(e) => setSistema(e.target.value)}
              >
                <option value="">Todos los sistemas</option>
                {sistemas.map((s) => (
                  <option key={s} value={s}>
                    {nombreSistema(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Contenido
            error={error}
            cargando={!datos}
            onReintentar={recargar}
            vacio={
              filas.length === 0 &&
              (todos.length === 0
                ? 'Todavía no hay cobros. Crea el primero con «Crear cobro».'
                : 'No hay cobros con estos filtros.')
            }
          >
            <Tabla columnas={['Empresa', 'Qué se cobra', ['Total', 'derecha'], 'Estado', '']}>
              {filas.map((p) => (
                <tr key={p.id_periodo} className={p.id_periodo === elegido ? 'elegida' : ''}>
                  <th scope="row">
                    {p.plan_suscripcion?.empresa?.nombre}
                    <small>{nombreSistema(p.plan_suscripcion?.empresa?.sistema)}</small>
                  </th>
                  <td>
                    {nombrePeriodo(p)}
                    <small className="corto">Vence {fecha(p.fecha_vencimiento)}</small>
                  </td>
                  <td className="derecha corto">
                    <strong>{dinero(p.total_periodo, p.moneda)}</strong>
                    {Number(p.descuento_total) > 0 && (
                      <small>{dinero(p.descuento_total, p.moneda)} de descuento</small>
                    )}
                    {debe(p) && Number(p.monto_pagado_acumulado) > 0 && (
                      <small>Falta {dinero(p.saldo_pendiente, p.moneda)}</small>
                    )}
                  </td>
                  <td>
                    <EstadoCobro periodo={p} />
                  </td>
                  <td className="derecha">
                    <button
                      type="button"
                      aria-label={`${esAdmin && debe(p) ? 'Cobrar' : 'Ver'} ${nombrePeriodo(p)}, ${nombreSistema(p.plan_suscripcion?.empresa?.sistema)}`}
                      onClick={() => setElegido(p.id_periodo)}
                    >
                      {esAdmin && debe(p) ? 'Cobrar' : 'Ver'}
                    </button>
                  </td>
                </tr>
              ))}
            </Tabla>
          </Contenido>
        </section>

        {abierto && (
          <DetalleCobro
            key={`${abierto.id_periodo}-${abierto.saldo_pendiente}`}
            periodo={abierto}
            onCambio={recargar}
            onCerrar={() => setElegido(null)}
          />
        )}
      </div>

      {creando && (
        <NuevoCobro
          periodos={vigentes}
          onCerrar={() => setCreando(false)}
          onCreado={async (id) => {
            setCreando(false);
            await recargar();
            setFiltro('todos');
            setElegido(id);
          }}
        />
      )}
    </>
  );
}
