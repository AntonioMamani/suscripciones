import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { ClientesService } from 'src/clientes/clientes.service';
import { CombosService } from 'src/combos/combos.service';
import { CuotasService } from 'src/cuotas/cuotas.service';
import { EmpresasEmisorasService } from 'src/empresas-emisoras/empresas-emisoras.service';
import { EmpresasService } from 'src/empresas/empresas.service';
import { PeriodosService } from 'src/periodos/periodos.service';
import { PlanesSuscripcionService } from 'src/planes-suscripcion/planes-suscripcion.service';
import { PlanesService } from 'src/planes/planes.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { SistemasService } from 'src/sistemas/sistemas.service';
import type { ApiResponse } from 'src/utils/apiResponse';
import { inicioDeDia, sumarMesesCorrido } from 'src/utils/fechas-suscripcion';

/** Un cliente con dos sistemas en combo (10% los 2 primeros meses) y 3 meses de cobros. Solo base local y vacía. */
const USUARIO = 'datos-ejemplo';
const iso = (f: Date) => f.toISOString().slice(0, 10);

async function dato<T>(respuesta: Promise<ApiResponse<T>>): Promise<T> {
  const r = await respuesta;
  if (!r.isSuccess || r.data === null) throw new Error(r.message);
  return r.data;
}

async function cargar() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  try {
    const host = new URL(process.env.DATABASE_URL ?? '').hostname;
    if (!['localhost', '127.0.0.1'].includes(host))
      throw new Error(`Solo se cargan en una base local, no en ${host}`);
    if (await app.get(PrismaService).client.sistemas.count())
      throw new Error('La base ya tiene datos: no se cargó nada');

    await dato(
      app
        .get(EmpresasEmisorasService)
        .guardar(
          { nombre: 'Emisora de ejemplo', nit: '1000', direccion: 'La Paz' },
          USUARIO,
        ),
    );
    const cliente = await dato(
      app
        .get(ClientesService)
        .crear({ nombre: 'Transportes de ejemplo', nit: '2000' }, USUARIO),
    );

    const hoy = new Date();
    const inicio = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth()));
    const suscripciones: number[] = [];
    for (const [sistema, precio] of [
      ['LOGISTICA', 1000],
      ['PLANNER', 500],
    ] as const) {
      const empresa = { sistema, id_externo: '1' };
      await dato(
        app
          .get(SistemasService)
          .crear({ codigo: sistema, nombre: sistema }, USUARIO),
      );
      await dato(
        app
          .get(EmpresasService)
          .guardar(sistema, { ...empresa, nombre: cliente.nombre }, USUARIO),
      );
      await dato(
        app
          .get(ClientesService)
          .vincularEmpresa(cliente.id_cliente, empresa, USUARIO),
      );
      const plan = await dato(
        app.get(PlanesService).crear(
          {
            sistema,
            nombre_plan: `${sistema} mensual`,
            tipo_plan: 'MENSUAL',
            precio,
          },
          USUARIO,
        ),
      );
      const contrato = await dato(
        app
          .get(PlanesSuscripcionService)
          .contratar(
            { ...empresa, id_plan: plan.id_plan, fecha_inicio: iso(inicio) },
            USUARIO,
          ),
      );
      suscripciones.push(contrato.id_plan_suscripcion);
    }

    await dato(
      app.get(CombosService).crear(
        {
          id_cliente: cliente.id_cliente,
          nombre: 'Combo Logística + Planner',
          detalles: suscripciones.map((id_plan_suscripcion) => ({
            id_plan_suscripcion,
            valor: 10,
            limite_periodos: 2,
          })),
        },
        USUARIO,
      ),
    );

    for (const id_plan_suscripcion of suscripciones) {
      for (const mes of [0, 1, 2]) {
        const periodo = await dato(
          app.get(PeriodosService).crear(
            {
              id_plan_suscripcion,
              tipo_cargo: 'MENSUAL',
              fecha_inicio_periodo: iso(sumarMesesCorrido(inicio, mes)),
            },
            USUARIO,
          ),
        );
        // Solo el primer mes queda pagado
        if (mes === 0)
          await dato(
            app.get(CuotasService).registrar(
              periodo.id_periodo,
              {
                monto_pagado: Number(periodo.saldo_pendiente),
                fecha_pago: iso(inicioDeDia(hoy)),
                metodo_pago: 'QR',
              },
              USUARIO,
            ),
          );
      }
    }
    console.log('Datos de ejemplo cargados');
  } finally {
    await app.close();
  }
}

cargar().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
