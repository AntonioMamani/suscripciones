import { inicioDeDia } from 'src/utils/fechas-suscripcion';
import {
  construirCargo,
  estadoSegunSaldo,
  PromoDisponible,
  resolverUnidades,
  validarTipoCargo,
} from './calculos';
import { calcularVencimiento, REGLAS_NEGOCIO } from './reglas-negocio';

const d = inicioDeDia;
const promo = (datos: Partial<PromoDisponible>): PromoDisponible => ({
  id_descuento_plan: 1,
  nombre: 'Promo',
  tipo_descuento: 'PORCENTAJE',
  valor: 10,
  aplica_a: 'TODOS',
  restantes: 1,
  usados: new Set(),
  ...datos,
});
const cargo = (promos: PromoDisponible[]) =>
  construirCargo({
    tipoCargo: 'MENSUAL',
    inicio: d('2026-12-10'),
    fin: d('2027-01-10'),
    unidades: 3,
    precio: 100,
    promos,
    hoy: d('2026-12-10'),
  });

describe('cálculos de cobro', () => {
  it('cobra unidades por precio y vence al final del periodo', () => {
    const { periodo } = cargo([]);
    expect(periodo).toMatchObject({
      subtotal_periodo: 300,
      total_periodo: 300,
      estado: 'PENDIENTE',
    });
    expect(periodo.fecha_vencimiento).toEqual(d('2027-01-10'));
  });

  it('suma promociones sin pasar del total y respeta cupo y tipo de cargo', () => {
    const { periodo, descuentos } = cargo([
      promo({}),
      promo({ id_descuento_plan: 2, restantes: 0 }),
      promo({ id_descuento_plan: 3, aplica_a: 'ANUAL' }),
      promo({ id_descuento_plan: 4, tipo_descuento: 'MONTO_FIJO', valor: 999 }),
    ]);
    expect(
      descuentos.map((x) => [x.id_descuento_plan, x.monto_descontado]),
    ).toEqual([
      [1, 30],
      [4, 270],
    ]);
    expect(periodo).toMatchObject({
      descuento_total: 300,
      total_periodo: 0,
      estado: 'PAGADO',
    });
  });

  it('exige la cantidad solo cuando el plan cobra por unidad', () => {
    const porUnidad = { modo_cobro: 'POR_UNIDAD', recurso_cobro: 'almacenes' };
    const fijo = { modo_cobro: 'FIJO', recurso_cobro: null };
    expect(resolverUnidades(porUnidad, 'MENSUAL', 4)).toEqual({ unidades: 4 });
    expect(resolverUnidades(porUnidad, 'MENSUAL')).toHaveProperty(
      'error',
      expect.stringContaining('almacenes'),
    );
    expect(resolverUnidades(fijo, 'MENSUAL')).toEqual({ unidades: 1 });
    expect(resolverUnidades(fijo, 'MENSUAL', 4)).toHaveProperty('error');
  });

  it('valida qué cargos admite cada plan', () => {
    const s = (
      tipo_plan: string,
      duracion_meses: number | null,
      precio: number | null = null,
    ) => ({
      soporte_cada_meses: precio ? 6 : null,
      precio_soporte: precio,
      plan: { tipo_plan, duracion_meses },
    });
    expect(validarTipoCargo(s('MENSUAL', 1), 'MENSUAL')).toBeNull();
    expect(validarTipoCargo(s('MENSUAL', 1), 'ANUAL')).not.toBeNull();
    expect(validarTipoCargo(s('PERPETUO', null), 'SOPORTE')).not.toBeNull();
    expect(validarTipoCargo(s('PERPETUO', null, 50), 'SOPORTE')).toBeNull();
  });

  it('vence recién al día siguiente de la fecha', () => {
    const vence = d('2026-12-10');
    expect(estadoSegunSaldo(10, 0, vence, d('2026-12-10'))).toBe('PENDIENTE');
    expect(estadoSegunSaldo(10, 5, vence, d('2026-12-10'))).toBe('PARCIAL');
    expect(estadoSegunSaldo(10, 5, vence, d('2026-12-11'))).toBe('VENCIDO');
    expect(estadoSegunSaldo(0, 10, vence, d('2026-12-11'))).toBe('PAGADO');
  });

  it('la regla de vencimiento se cambia en un solo lugar', () => {
    const original = REGLAS_NEGOCIO.vencimiento;
    try {
      REGLAS_NEGOCIO.vencimiento = 'INICIO';
      expect(calcularVencimiento(d('2026-12-10'), d('2027-12-10'))).toEqual(
        d('2026-12-10'),
      );
    } finally {
      REGLAS_NEGOCIO.vencimiento = original;
    }
  });
});
