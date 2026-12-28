/** Base en memoria para las pruebas: imita solo lo que usa este back. No revisa el SQL ni los bloqueos. */
const CLAVES: Record<string, string> = {
  sistemas: 'codigo',
  clientes: 'id_cliente',
  empresas: 'id_empresa',
  combos: 'id_combo',
  planes: 'id_plan',
  planes_suscripcion: 'id_plan_suscripcion',
  descuentos_plan: 'id_descuento_plan',
  periodos: 'id_periodo',
  descuentos_periodo: 'id_descuento_periodo',
  cuotas: 'id_cuota',
  recibos: 'id_recibo',
  recibos_detalles: 'id_detalle_recibo',
  empresas_emisoras: 'id_empresa_emisora',
  correlativos: 'id_correlativo',
};
// relación: [tabla, columna que une, es lista]
const RELACIONES: Record<string, Record<string, [string, string, boolean]>> = {
  planes_suscripcion: {
    empresa: ['empresas', 'id_empresa', false],
    plan: ['planes', 'id_plan', false],
  },
  clientes: {
    empresas: ['empresas', 'id_cliente', true],
  },
  combos: {
    descuentos: ['descuentos_plan', 'id_combo', true],
  },
  descuentos_plan: {
    plan_suscripcion: ['planes_suscripcion', 'id_plan_suscripcion', false],
    descuentos_periodos: ['descuentos_periodo', 'id_descuento_plan', true],
  },
  periodos: {
    plan_suscripcion: ['planes_suscripcion', 'id_plan_suscripcion', false],
    descuentos: ['descuentos_periodo', 'id_periodo', true],
    cuotas: ['cuotas', 'id_periodo', true],
    recibos: ['recibos', 'id_periodo', true],
  },
  recibos: {
    periodo: ['periodos', 'id_periodo', false],
    detalles: ['recibos_detalles', 'id_recibo', true],
    empresa_emisora: ['empresas_emisoras', 'id_empresa_emisora', false],
  },
};
const POR_DEFECTO: Record<string, any> = {
  planes: {
    modo_cobro: 'FIJO',
    moneda: 'BOB',
    recurso_cobro: null,
    limites: null,
    opciones: null,
  },
  descuentos_plan: {
    tipo_descuento: 'PORCENTAJE',
    aplica_a: 'TODOS',
    limite_periodos: 1,
    id_combo: null,
  },
  combos: { estado: 'ACTIVO' },
  empresas: { id_cliente: null },
  planes_suscripcion: { limites: null, opciones: null },
  periodos: { monto_pagado_acumulado: 0 },
  recibos: { estado: 'EMITIDO' },
};

export function crearPrismaMemoria() {
  const db: Record<string, any[]> = Object.fromEntries(
    Object.keys(CLAVES).map((t) => [t, []]),
  );

  const valor = (v: any) => (v instanceof Date ? v.getTime() : v);
  const unir = (tabla: string, fila: any, rel: string) => {
    const [destino, col, lista] = RELACIONES[tabla][rel];
    const filas = db[destino].filter((f) => f[col] === fila[col]);
    return lista ? filas : filas[0];
  };
  const cumple = (tabla: string, fila: any, where: any = {}): boolean =>
    Object.entries(where).every(([k, v]: [string, any]) => {
      if (v === undefined) return true;
      if (RELACIONES[tabla]?.[k])
        return cumple(RELACIONES[tabla][k][0], unir(tabla, fila, k), v);
      if (v && typeof v === 'object' && !(v instanceof Date)) {
        if ('in' in v) return v.in.includes(fila[k]);
        if ('not' in v) return fila[k] !== v.not;
        if ('gt' in v) return valor(fila[k]) > valor(v.gt);
        if ('lt' in v) return fila[k] != null && valor(fila[k]) < valor(v.lt);
        return cumple(tabla, fila, v); // clave compuesta
      }
      return valor(fila[k]) === valor(v);
    });
  const ordenar = (filas: any[], orderBy: any) => {
    const reglas = [orderBy ?? []]
      .flat()
      .map((o: any) => Object.entries(o)[0]) as [string, string][];
    return [...filas].sort((a, b) => {
      for (const [col, dir] of reglas) {
        const d = valor(a[col]) - valor(b[col]);
        if (d) return dir === 'desc' ? -d : d;
      }
      return 0;
    });
  };
  const armar = (tabla: string, fila: any, args: any = {}): any => {
    const salida = { ...fila };
    for (const [rel, sub] of Object.entries({
      ...args.include,
      ...args.select,
    }) as [string, any][]) {
      if (rel === '_count') {
        salida._count = {};
        for (const [r, f] of Object.entries(sub.select) as [string, any][]) {
          salida._count[r] = unir(tabla, fila, r).filter((x: any) =>
            cumple(RELACIONES[tabla][r][0], x, f.where),
          ).length;
        }
      } else if (RELACIONES[tabla]?.[rel]) {
        const [destino, , lista] = RELACIONES[tabla][rel];
        const datos = unir(tabla, fila, rel);
        salida[rel] = lista
          ? ordenar(
              datos.filter((x: any) => cumple(destino, x, sub.where)),
              sub.orderBy,
            ).map((x) => armar(destino, x, sub))
          : armar(destino, datos, sub);
      }
    }
    return salida;
  };
  const aplicar = (fila: any, data: any) => {
    for (const [k, v] of Object.entries(data) as [string, any][]) {
      if (v !== undefined) fila[k] = v?.increment ? fila[k] + v.increment : v;
    }
  };

  const modelo = (tabla: string) => {
    const buscar = (args: any = {}) => {
      const filas = ordenar(
        db[tabla].filter((f) => cumple(tabla, f, args.where)),
        args.orderBy,
      );
      return filas.slice(
        args.skip ?? 0,
        (args.skip ?? 0) + (args.take ?? filas.length),
      );
    };
    const uno = (args: any) => {
      const fila = buscar(args)[0];
      return fila ? armar(tabla, fila, args) : null;
    };
    const crear = (args: any) => {
      const fila: any = { esta_activo: true, ...POR_DEFECTO[tabla] };
      if (tabla !== 'sistemas') fila[CLAVES[tabla]] = db[tabla].length + 1;
      db[tabla].push(fila);
      for (const [k, v] of Object.entries(args.data) as [string, any][]) {
        if (RELACIONES[tabla]?.[k]) {
          const [destino, col] = RELACIONES[tabla][k];
          for (const hijo of v.create)
            client[destino].crearFila({ data: { ...hijo, [col]: fila[col] } });
        } else if (v !== undefined) fila[k] = v;
      }
      return armar(tabla, fila, args);
    };
    const cambiar = (args: any) => {
      const fila = buscar({ where: args.where })[0];
      if (!fila) throw new Error(`No existe en ${tabla}`);
      aplicar(fila, args.data);
      return armar(tabla, fila, args);
    };
    return {
      crearFila: crear,
      findMany: async (args: any = {}) =>
        buscar(args).map((f) => armar(tabla, f, args)),
      findFirst: async (args: any) => uno(args),
      findUnique: async (args: any) => uno(args),
      findUniqueOrThrow: async (args: any) => uno(args),
      count: async (args: any) => buscar(args).length,
      create: async (args: any) => crear(args),
      update: async (args: any) => cambiar(args),
      updateMany: async (args: any) => {
        const filas = buscar({ where: args.where });
        filas.forEach((f) => aplicar(f, args.data));
        return { count: filas.length };
      },
      upsert: async (args: any) =>
        buscar({ where: args.where }).length
          ? cambiar({ where: args.where, data: args.update })
          : crear({ data: args.create }),
    };
  };

  const client: any = Object.fromEntries(
    Object.keys(CLAVES).map((t) => [t, modelo(t)]),
  );
  client.$queryRaw = async () => [];
  client.$transaction = async (fn: any) => fn(client);
  return { db, client };
}
