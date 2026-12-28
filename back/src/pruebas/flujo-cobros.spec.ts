import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { PrismaService } from 'src/prisma/prisma.service';
import { generarClave } from 'src/seguridad/clave';
import {
  finDeDia,
  inicioDeDia,
  sumarMesesCorrido,
} from 'src/utils/fechas-suscripcion';
import { crearPrismaMemoria } from './prisma-memoria';

/** El back completo por HTTP, con la base en memoria. */
describe('flujo de cobros', () => {
  const admin = generarClave();
  const huellaPrevia = process.env.ADMIN_API_KEY_HASH;
  const hoy = inicioDeDia(new Date());
  const iso = (f: Date) => f.toISOString().slice(0, 10);
  let app: INestApplication;
  let url: string;
  let db: Record<string, any[]>;
  let claveInv: string;

  const pedir = async (
    metodo: string,
    ruta: string,
    body?: unknown,
    cabeceras?: Record<string, string>,
  ) => {
    const res = await fetch(`${url}${ruta}`, {
      method: metodo,
      headers: {
        'content-type': 'application/json',
        ...(cabeceras ?? {
          'x-api-key': admin.clave,
          'x-usuario': 'jefe@prueba.com',
        }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: (await res.json()) as any };
  };
  const comoInventario = () => ({
    'x-api-key': claveInv,
    'x-sistema': 'INVENTARIO',
    'x-usuario': 'ana',
  });
  const pago = (monto: number) => ({
    monto_pagado: monto,
    fecha_pago: iso(hoy),
    metodo_pago: 'QR',
  });

  beforeEach(async () => {
    process.env.ADMIN_API_KEY_HASH = admin.huella;
    const memoria = crearPrismaMemoria();
    db = memoria.db;
    const conectar = jest
      .spyOn(PrismaService.prototype, 'onModuleInit')
      .mockResolvedValue(undefined);
    app = await NestFactory.create(AppModule, { logger: false });
    Object.defineProperty(app.get(PrismaService), 'client', {
      value: memoria.client,
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0, '127.0.0.1');
    conectar.mockRestore();
    url = await app.getUrl();

    for (const codigo of ['LOGISTICA', 'INVENTARIO'])
      await pedir('POST', '/sistemas', { codigo, nombre: codigo });
    claveInv = (await pedir('POST', '/sistemas/INVENTARIO/clave')).body.data
      .clave;
    await pedir('PUT', '/empresas-emisoras/activa', {
      nombre: 'Emisora',
      nit: '1',
      direccion: 'Calle 1',
    });
    await pedir(
      'POST',
      '/empresas',
      { id_externo: 'cm4abc', nombre: 'Tienda' },
      comoInventario(),
    );
    await pedir('POST', '/empresas', {
      sistema: 'LOGISTICA',
      id_externo: '15',
      nombre: 'Camiones',
    });
  });

  afterEach(async () => {
    // onModuleDestroy desconecta un cliente que la memoria no tiene
    (app.get(PrismaService).client as any).$disconnect = async () => undefined;
    await app.close();
  });
  afterAll(() => {
    if (huellaPrevia === undefined) delete process.env.ADMIN_API_KEY_HASH;
    else process.env.ADMIN_API_KEY_HASH = huellaPrevia;
  });

  /** Plan por almacén de 100 contratado por la tienda; devuelve el periodo de 3 almacenes. */
  const prepararPeriodo = async (tipo: 'MENSUAL' | 'ANUAL', inicio = hoy) => {
    const plan = await pedir('POST', '/planes', {
      sistema: 'INVENTARIO',
      nombre_plan: 'ORO',
      tipo_plan: tipo,
      precio: 100,
      modo_cobro: 'POR_UNIDAD',
      recurso_cobro: 'almacenes',
      limites: { almacenes: 5 },
      opciones: { permite_peps: true },
    });
    expect(plan.body.isSuccess).toBe(true);
    const contrato = await pedir('POST', '/planes-suscripcion', {
      sistema: 'INVENTARIO',
      id_externo: 'cm4abc',
      id_plan: plan.body.data.id_plan,
      fecha_inicio: iso(inicio),
    });
    expect(contrato.body.isSuccess).toBe(true);
    const periodo = await pedir('POST', '/periodos', {
      id_plan_suscripcion: contrato.body.data.id_plan_suscripcion,
      tipo_cargo: tipo,
      fecha_inicio_periodo: iso(inicio),
      cantidad_unidades: 3,
    });
    expect(periodo.body).toMatchObject({
      isSuccess: true,
      data: { total_periodo: 300 },
    });
    return {
      idPlan: plan.body.data.id_plan as number,
      id: periodo.body.data.id_periodo as number,
    };
  };

  it('sin clave, con clave ajena o como sistema no se puede cobrar', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    const ruta = `/periodos/${id}/cuotas`;
    expect((await pedir('POST', ruta, pago(300), {})).status).toBe(401);
    expect(
      (
        await pedir('POST', ruta, pago(300), {
          'x-api-key': 'otra',
          'x-usuario': 'x',
        })
      ).status,
    ).toBe(401);
    expect(
      (await pedir('POST', ruta, pago(300), comoInventario())).status,
    ).toBe(403);
    // La clave de INVENTARIO no sirve haciéndose pasar por LOGISTICA ni por administrador
    expect(
      (
        await pedir('GET', '/periodos', undefined, {
          ...comoInventario(),
          'x-sistema': 'LOGISTICA',
        })
      ).status,
    ).toBe(401);
    expect(
      (await pedir('GET', '/sistemas', undefined, { 'x-api-key': claveInv }))
        .status,
    ).toBe(401);
    // Escribir sin decir quién
    expect(
      (await pedir('POST', ruta, pago(300), { 'x-api-key': admin.clave }))
        .status,
    ).toBe(400);
    expect(db.cuotas).toHaveLength(0);
  });

  it('sin ADMIN_API_KEY_HASH nadie entra como administrador', async () => {
    process.env.ADMIN_API_KEY_HASH = '';
    expect((await pedir('GET', '/sistemas')).status).toBe(401);
  });

  it('un sistema solo ve lo suyo y nunca sale la huella de la clave', async () => {
    const propias = await pedir(
      'GET',
      '/empresas',
      undefined,
      comoInventario(),
    );
    expect(propias.body.data.map((e: any) => e.id_externo)).toEqual(['cm4abc']);
    expect(
      (
        await pedir(
          'GET',
          '/empresas?sistema=LOGISTICA',
          undefined,
          comoInventario(),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await pedir(
          'GET',
          '/estado-cuenta?id_externo=15',
          undefined,
          comoInventario(),
        )
      ).status,
    ).toBe(404);
  });

  it('mensual: paga completo, emite recibo numerado y extiende; al anular se deshace', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    expect(
      (await pedir('POST', `/periodos/${id}/cuotas`, pago(100))).body.isSuccess,
    ).toBe(false);

    const pre = await pedir('POST', `/periodos/${id}/prerecibo`);
    expect(pre.body.data).toMatchObject({
      nro_recibo: `PR-01/${hoy.getUTCFullYear()}`,
      monto_total: 300,
    });

    const res = await pedir('POST', `/periodos/${id}/cuotas`, pago(300));
    expect(res.body.data.periodo).toMatchObject({
      estado: 'PAGADO',
      saldo_pendiente: 0,
    });
    expect(res.body.data.recibo).toMatchObject({
      nro_recibo: `RC-01/${hoy.getUTCFullYear()}`,
      monto_total: 300,
    });
    expect(db.planes_suscripcion[0].fecha_fin).toEqual(
      finDeDia(sumarMesesCorrido(hoy, 1)),
    );
    expect(
      (await pedir('POST', `/periodos/${id}/cuotas`, pago(300))).body.isSuccess,
    ).toBe(false);
    expect((await pedir('DELETE', `/periodos/${id}`)).body.isSuccess).toBe(
      false,
    );

    const anulada = await pedir(
      'DELETE',
      `/periodos/${id}/cuotas/${res.body.data.cuota.id_cuota}`,
    );
    expect(anulada.body.data.periodo).toMatchObject({
      estado: 'PENDIENTE',
      saldo_pendiente: 300,
    });
    expect(db.recibos.find((r) => r.tipo_documento === 'RECIBO')).toMatchObject(
      { estado: 'ANULADO' },
    );
    expect((await pedir('DELETE', `/periodos/${id}`)).body.data.estado).toBe(
      'ANULADO',
    );
  });

  it('pagar el segundo mes extiende la suscripción un mes más', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    await pedir('POST', `/periodos/${id}/cuotas`, pago(300));
    const segundo = await pedir('POST', '/periodos', {
      id_plan_suscripcion: 1,
      tipo_cargo: 'MENSUAL',
      fecha_inicio_periodo: iso(sumarMesesCorrido(hoy, 1)),
      cantidad_unidades: 3,
    });
    const antes = db.planes_suscripcion[0].fecha_fin;
    await pedir(
      'POST',
      `/periodos/${segundo.body.data.id_periodo}/cuotas`,
      pago(300),
    );
    expect(db.planes_suscripcion[0].fecha_fin).toEqual(
      finDeDia(sumarMesesCorrido(sumarMesesCorrido(hoy, 1), 1)),
    );
    expect(db.planes_suscripcion[0].fecha_fin > antes).toBe(true);
  });

  it('anual: admite pagos parciales y solo anula la última cuota', async () => {
    const { id } = await prepararPeriodo('ANUAL');
    const c1 = await pedir('POST', `/periodos/${id}/cuotas`, pago(100.5));
    expect(c1.body.data.periodo).toMatchObject({
      estado: 'PARCIAL',
      saldo_pendiente: 199.5,
    });
    expect(
      (await pedir('POST', `/periodos/${id}/cuotas`, pago(200))).body.isSuccess,
    ).toBe(false);
    const c2 = await pedir('POST', `/periodos/${id}/cuotas`, pago(199.5));
    expect(c2.body.data).toMatchObject({
      cuota: { nro_cuota: 2 },
      periodo: { estado: 'PAGADO', saldo_pendiente: 0 },
    });
    const primera = await pedir(
      'DELETE',
      `/periodos/${id}/cuotas/${c1.body.data.cuota.id_cuota}`,
    );
    expect(primera.body.isSuccess).toBe(false);
  });

  it('descuento puntual recalcula el saldo y anula el pre-recibo viejo', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    await pedir('POST', `/periodos/${id}/prerecibo`);
    const con = await pedir('POST', `/periodos/${id}/descuentos`, {
      motivo: 'Fidelidad',
      valor: 10,
    });
    expect(con.body.data).toMatchObject({
      descuento_total: 30,
      saldo_pendiente: 270,
    });
    expect(db.recibos[0].estado).toBe('ANULADO');
    const sin = await pedir(
      'DELETE',
      `/periodos/${id}/descuentos/${con.body.data.descuentos[0].id_descuento_periodo}`,
    );
    expect(sin.body.data.saldo_pendiente).toBe(300);
  });

  it('la promoción se aplica hasta su límite', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    await pedir('DELETE', `/periodos/${id}`);
    await pedir('POST', '/descuentos-plan', {
      id_plan_suscripcion: 1,
      nombre: 'Lanzamiento',
      valor: 50,
    });
    const totales: number[] = [];
    for (const mes of [0, 1]) {
      const p = await pedir('POST', '/periodos', {
        id_plan_suscripcion: 1,
        tipo_cargo: 'MENSUAL',
        fecha_inicio_periodo: iso(sumarMesesCorrido(hoy, mes)),
        cantidad_unidades: 3,
      });
      totales.push(p.body.data.total_periodo);
    }
    expect(totales).toEqual([150, 300]);
    expect((await pedir('GET', '/descuentos-plan')).body.data[0]).toMatchObject(
      { agotado: true },
    );
  });

  it('mora: el sistema la ve con los límites copiados al contratar, sin bloquear', async () => {
    const { idPlan } = await prepararPeriodo(
      'MENSUAL',
      sumarMesesCorrido(hoy, -3),
    );
    await pedir('PATCH', `/planes/${idPlan}`, { limites: { almacenes: 99 } });
    const { body } = await pedir(
      'GET',
      '/estado-cuenta?id_externo=cm4abc',
      undefined,
      comoInventario(),
    );
    expect(body.data).toMatchObject({
      nivel: 'EN_MORA',
      bloquear: false,
      monto_vencido: 300,
      suscripcion: {
        limites: { almacenes: 5 },
        opciones: { permite_peps: true },
      },
    });
    expect(body.data.dias_mora).toBeGreaterThan(50);
  });

  it('rechaza mezclar sistemas, un segundo plan activo y características desconocidas', async () => {
    const { idPlan } = await prepararPeriodo('MENSUAL');
    const contrato = { id_plan: idPlan, fecha_inicio: iso(hoy) };
    const ajena = await pedir('POST', '/planes-suscripcion', {
      ...contrato,
      sistema: 'LOGISTICA',
      id_externo: '15',
    });
    expect(ajena.body.message).toContain('sistemas distintos');
    const doble = await pedir('POST', '/planes-suscripcion', {
      ...contrato,
      sistema: 'INVENTARIO',
      id_externo: 'cm4abc',
    });
    expect(doble.body.message).toContain('ya tiene un plan activo');
    const plan = {
      sistema: 'INVENTARIO',
      nombre_plan: 'X',
      tipo_plan: 'MENSUAL',
      precio: 1,
    };
    expect(
      (await pedir('POST', '/planes', { ...plan, limites: { bodegas: 1 } }))
        .body.isSuccess,
    ).toBe(false);
    expect(
      (await pedir('POST', '/planes', { ...plan, modo_cobro: 'POR_UNIDAD' }))
        .body.isSuccess,
    ).toBe(false);
  });

  it('un descuento del 100% deja el periodo pagado y al quitarlo vuelve a deberse', async () => {
    const { id } = await prepararPeriodo('MENSUAL');
    const con = await pedir('POST', `/periodos/${id}/descuentos`, {
      motivo: 'Cortesía',
      valor: 100,
    });
    expect(con.body.data).toMatchObject({
      estado: 'PAGADO',
      saldo_pendiente: 0,
    });
    const sin = await pedir(
      'DELETE',
      `/periodos/${id}/descuentos/${con.body.data.descuentos[0].id_descuento_periodo}`,
    );
    expect(sin.body.data).toMatchObject({
      estado: 'PENDIENTE',
      saldo_pendiente: 300,
    });
  });

  describe('combos', () => {
    const contratar = async (
      sistema: string,
      id_externo: string,
      precio: number,
    ) => {
      const plan = await pedir('POST', '/planes', {
        sistema,
        nombre_plan: `Plan ${sistema}`,
        tipo_plan: 'MENSUAL',
        precio,
      });
      const contrato = await pedir('POST', '/planes-suscripcion', {
        sistema,
        id_externo,
        id_plan: plan.body.data.id_plan,
        fecha_inicio: iso(hoy),
      });
      return contrato.body.data.id_plan_suscripcion as number;
    };
    const cobrar = async (id_plan_suscripcion: number, mes: number) =>
      (
        await pedir('POST', '/periodos', {
          id_plan_suscripcion,
          tipo_cargo: 'MENSUAL',
          fecha_inicio_periodo: iso(sumarMesesCorrido(hoy, mes)),
        })
      ).body.data.total_periodo as number;
    const detalle = (id_plan_suscripcion: number) => ({
      id_plan_suscripcion,
      valor: 10,
      limite_periodos: 2,
    });
    let a: number;
    let b: number;

    beforeEach(async () => {
      a = await contratar('LOGISTICA', '15', 1000);
      b = await contratar('INVENTARIO', 'cm4abc', 500);
      await pedir('POST', '/clientes', { nombre: 'Grupo', nit: '99' });
      await pedir('POST', '/clientes/1/empresas', {
        sistema: 'LOGISTICA',
        id_externo: '15',
      });
    });
    const vincularB = () =>
      pedir('POST', '/clientes/1/empresas', {
        sistema: 'INVENTARIO',
        id_externo: 'cm4abc',
      });
    const crearCombo = (ids = [a, b]) =>
      pedir('POST', '/combos', {
        id_cliente: 1,
        nombre: 'Combo',
        detalles: ids.map(detalle),
      });

    it('descuenta los 2 primeros meses de cada sistema', async () => {
      await vincularB();
      expect((await crearCombo()).body.isSuccess).toBe(true);
      const totales: number[][] = [];
      for (const mes of [0, 1, 2])
        totales.push([await cobrar(a, mes), await cobrar(b, mes)]);
      expect(totales).toEqual([
        [900, 450],
        [900, 450],
        [1000, 500],
      ]);
    });

    it('al dar de baja un sistema, el otro pierde el descuento que le quedaba', async () => {
      await vincularB();
      await crearCombo();
      expect(await cobrar(a, 0)).toBe(900);
      const baja = await pedir('DELETE', `/planes-suscripcion/${b}`);
      expect(baja.body.message).toContain('combo finalizado');
      expect(db.combos[0]).toMatchObject({ estado: 'FINALIZADO' });
      expect(await cobrar(a, 1)).toBe(1000);
      // Lo ya cobrado no cambia
      expect(db.periodos[0].total_periodo).toBe(900);
    });

    it('rechaza combos mal armados', async () => {
      // La empresa de INVENTARIO todavía no es del cliente
      expect((await crearCombo()).body.message).toContain('no es del cliente');
      await vincularB();
      expect((await crearCombo([a])).status).toBe(400);
      expect((await crearCombo([a, a])).body.message).toContain(
        'sistema distinto',
      );
      await crearCombo();
      expect((await crearCombo()).body.message).toContain(
        'ya está en el combo',
      );
      expect(
        (await pedir('DELETE', '/descuentos-plan/1')).body.message,
      ).toContain('finalice el combo');
      expect(
        (await pedir('GET', '/combos', undefined, comoInventario())).status,
      ).toBe(403);
    });
  });
});
