import { useState } from 'react';
import type { TipoDescuento } from '@/features/combos';
import { hoyIso, limpiarVacios } from '@/shared/api/client';
import { BotonCerrar, Campo, Formulario, Opciones } from '@/shared/components/ui';
import { useEnviar, usePanel } from '@/shared/context/PanelContext';
import {
  debe,
  dinero,
  etiqueta,
  fecha,
  nombrePeriodo,
  nombreSistema,
  textoDescuento,
} from '@/shared/lib/formato';
import type { MetodoPago, Periodo } from '../types';

interface Props {
  periodo: Periodo;
  onCambio: () => Promise<void>;
  onCerrar: () => void;
}

export function DetalleCobro({ periodo: p, onCambio, onCerrar }: Props) {
  const { esAdmin, confirmar } = usePanel();
  const { enviar, enviando } = useEnviar();
  const [rebajando, setRebajando] = useState(false);
  const pagos = p.cuotas ?? [];
  const vigente = p.estado !== 'ANULADO';
  const sinPagos = pagos.length === 0;
  const ruta = `/periodos/${p.id_periodo}`;

  async function hacer(metodo: 'POST' | 'DELETE', sub: string) {
    if (await enviar(metodo, ruta + sub)) await onCambio();
  }

  async function anularCobro() {
    const si = await confirmar({
      titulo: 'Anular este cobro',
      texto: 'Deja de contar como deuda. Si usó un descuento, queda libre para otro cobro.',
      boton: 'Anular cobro',
    });
    if (si !== null) await hacer('DELETE', '');
  }

  async function anularPago(idCuota: number) {
    const si = await confirmar({
      titulo: 'Anular el último pago',
      texto: 'También se anula su recibo y el monto vuelve a quedar por cobrar.',
      boton: 'Anular pago',
    });
    if (si !== null) await hacer('DELETE', `/cuotas/${idCuota}`);
  }

  return (
    <aside className="caja relleno detalle" aria-label="Detalle del cobro">
      <div className="entre">
        <div>
          <h2>
            {nombreSistema(p.plan_suscripcion?.empresa?.sistema)}, {nombrePeriodo(p).toLowerCase()}
          </h2>
          <div className="suave">{p.plan_suscripcion?.empresa?.nombre}</div>
        </div>
        <BotonCerrar onClick={onCerrar} />
      </div>

      <div className="cuenta">
        <div className="entre">
          <span>
            {p.cantidad_unidades > 1
              ? `${p.cantidad_unidades} × ${dinero(p.precio_unitario, p.moneda)}`
              : 'Precio'}
          </span>
          <span>{dinero(p.subtotal_periodo, p.moneda)}</span>
        </div>
        {p.descuentos?.map((d) => (
          <div key={d.id_descuento_periodo}>
            <div className="entre">
              <span>
                {d.motivo}
                {d.tipo_descuento === 'PORCENTAJE' && `, ${textoDescuento(d)}`}
              </span>
              <span className="corto">− {dinero(d.monto_descontado, p.moneda)}</span>
            </div>
            {esAdmin && vigente && sinPagos && (
              <button
                type="button"
                className="peligro"
                disabled={enviando}
                onClick={() => hacer('DELETE', `/descuentos/${d.id_descuento_periodo}`)}
              >
                Quitar descuento
              </button>
            )}
          </div>
        ))}
        <div className="entre total">
          <span>Total</span>
          <span className="cifra">{dinero(p.total_periodo, p.moneda)}</span>
        </div>
        {debe(p) && !sinPagos && (
          <div className="entre">
            <span>Falta pagar</span>
            <strong>{dinero(p.saldo_pendiente, p.moneda)}</strong>
          </div>
        )}
      </div>

      {p.observaciones && <p className="suave">Nota: {p.observaciones}</p>}
      {!vigente && <div className="aviso">Este cobro está anulado.</div>}

      {pagos.length > 0 && (
        <div className="separado formulario">
          <h3>Pagos</h3>
          {pagos.map((c, i) => (
            <div key={c.id_cuota}>
              <div className="entre">
                <span>
                  {fecha(c.fecha_pago)}, {etiqueta(c.metodo_pago)}
                </span>
                <strong>{dinero(c.monto_pagado, p.moneda)}</strong>
              </div>
              {c.nro_comprobante_pago && <div className="suave">Comprobante {c.nro_comprobante_pago}</div>}
              {esAdmin && i === pagos.length - 1 && (
                <button
                  type="button"
                  className="peligro"
                  disabled={enviando}
                  onClick={() => anularPago(c.id_cuota)}
                >
                  Anular {pagos.length > 1 ? 'último pago' : 'pago'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {esAdmin && debe(p) && (
        <div className="separado">
          <FormPago periodo={p} onPagado={onCambio} />
        </div>
      )}

      {esAdmin && vigente && (
        <div className="separado">
          {rebajando ? (
            <FormRebaja
              ruta={ruta}
              moneda={p.moneda}
              onCancelar={() => setRebajando(false)}
              onListo={onCambio}
            />
          ) : (
            <div className="fila">
              {debe(p) && (
                <button
                  type="button"
                  className="enlace"
                  disabled={enviando}
                  onClick={() => hacer('POST', '/prerecibo')}
                >
                  Emitir pre-recibo
                </button>
              )}
              {sinPagos && debe(p) && (
                <button type="button" className="enlace" onClick={() => setRebajando(true)}>
                  Agregar descuento
                </button>
              )}
              {sinPagos && (
                <button type="button" className="peligro" disabled={enviando} onClick={anularCobro}>
                  Anular cobro
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {p.recibos && p.recibos.length > 0 && (
        <p className="suave">
          Documentos: {p.recibos.map((r) => r.nro_recibo).join(', ')}.{' '}
          <a href="#/recibos">Ver recibos</a>
        </p>
      )}
    </aside>
  );
}

function FormPago({ periodo: p, onPagado }: { periodo: Periodo; onPagado: () => Promise<void> }) {
  const { enviar, enviando } = useEnviar();
  const completo = p.tipo_cargo === 'MENSUAL';
  const [metodo, setMetodo] = useState<MetodoPago>('QR');
  const [monto, setMonto] = useState(String(Number(p.saldo_pendiente)));
  const [dia, setDia] = useState(hoyIso());
  const [comprobante, setComprobante] = useState('');
  const [nota, setNota] = useState('');

  async function pagar() {
    const res = await enviar(
      'POST',
      `/periodos/${p.id_periodo}/cuotas`,
      limpiarVacios({
        monto_pagado: completo ? Number(p.saldo_pendiente) : Number(monto),
        fecha_pago: dia,
        metodo_pago: metodo,
        nro_comprobante_pago: comprobante,
        observaciones: nota,
      }),
    );
    if (res) await onPagado();
  }

  return (
    <Formulario
      onEnviar={pagar}
      enviando={enviando}
      boton={`Registrar pago de ${dinero(completo ? p.saldo_pendiente : monto, p.moneda)}`}
    >
      <fieldset>
        <legend>¿Cómo pagó?</legend>
        <Opciones
          nombre="¿Cómo pagó?"
          valor={metodo}
          onCambio={setMetodo}
          opciones={(['QR', 'EFECTIVO', 'TRANSFERENCIA', 'DEPOSITO_BANCARIO'] as const).map((m) => [
            m,
            etiqueta(m),
          ])}
        />
      </fieldset>
      {completo ? (
        <p className="suave">El plan mensual se paga completo, en un solo pago.</p>
      ) : (
        <Campo nombre="Monto" ayuda="Puede pagar solo una parte">
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={Number(p.saldo_pendiente)}
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            required
          />
        </Campo>
      )}
      <div className="fila arriba">
        <Campo nombre="Fecha">
          <input
            type="date"
            max={hoyIso()}
            value={dia}
            onChange={(e) => setDia(e.target.value)}
            required
          />
        </Campo>
        <Campo nombre="Comprobante">
          <input
            placeholder="Opcional"
            maxLength={100}
            value={comprobante}
            onChange={(e) => setComprobante(e.target.value)}
          />
        </Campo>
      </div>
      <Campo nombre="Nota">
        <input
          placeholder="Opcional"
          maxLength={500}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      </Campo>
    </Formulario>
  );
}

function FormRebaja(props: {
  ruta: string;
  moneda: string;
  onCancelar: () => void;
  onListo: () => Promise<void>;
}) {
  const { enviar, enviando } = useEnviar();
  const [motivo, setMotivo] = useState('');
  const [tipo, setTipo] = useState<TipoDescuento>('PORCENTAJE');
  const [valor, setValor] = useState('');

  async function aplicar() {
    const res = await enviar('POST', `${props.ruta}/descuentos`, {
      motivo: motivo.trim(),
      tipo_descuento: tipo,
      valor: Number(valor),
    });
    if (res) await props.onListo();
  }

  return (
    <Formulario
      onEnviar={aplicar}
      enviando={enviando}
      boton="Aplicar descuento"
      onCancelar={props.onCancelar}
    >
      <h3>Descuento solo para este cobro</h3>
      <Campo nombre="Motivo">
        <input
          maxLength={200}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          autoFocus
          required
        />
      </Campo>
      <div className="fila arriba">
        <Campo nombre="Tipo">
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoDescuento)}>
            <option value="PORCENTAJE">Porcentaje</option>
            <option value="MONTO_FIJO">Monto ({props.moneda})</option>
          </select>
        </Campo>
        <Campo nombre="Cuánto">
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={tipo === 'PORCENTAJE' ? 100 : undefined}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            required
          />
        </Campo>
      </div>
    </Formulario>
  );
}
