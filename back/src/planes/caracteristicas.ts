/**
 * Lo que cada sistema reconoce dentro de `limites` (cuánto) y `opciones` (qué está encendido).
 * Un límite que no figura = sin límite. Una opción que no figura = apagada.
 * Un sistema que no está aquí acepta cualquier nombre (PLANNER todavía no definió los suyos).
 */
const CARACTERISTICAS: Record<
  string,
  { limites: string[]; opciones: string[] }
> = {
  LOGISTICA: {
    limites: [
      'vehiculos',
      'clientes',
      'viajes',
      'unidades_arrastre',
      'cotizaciones',
    ],
    opciones: ['gps_activado'],
  },
  INVENTARIO: {
    limites: ['almacenes', 'productos', 'usuarios'],
    opciones: ['permite_peps', 'permite_ueps', 'permite_promedio'],
  },
};

function revisar(
  sistema: string,
  tipo: 'limites' | 'opciones',
  valores: Record<string, unknown> | null | undefined,
  valorValido: (v: unknown) => boolean,
  detalle: string,
): string | null {
  if (!valores) return null;
  const conocidas = CARACTERISTICAS[sistema]?.[tipo];
  for (const [clave, valor] of Object.entries(valores)) {
    if (conocidas && !conocidas.includes(clave)) {
      return `"${clave}" no existe en ${tipo} de ${sistema}. Use: ${conocidas.join(', ')}`;
    }
    if (!valorValido(valor)) return `${tipo}.${clave} debe ser ${detalle}`;
  }
  return null;
}

/** null si todo está bien; si no, el mensaje de error. */
export function validarCaracteristicas(
  sistema: string,
  datos: {
    limites?: Record<string, unknown> | null;
    opciones?: Record<string, unknown> | null;
  },
): string | null {
  return (
    revisar(
      sistema,
      'limites',
      datos.limites,
      (v) => Number.isInteger(v) && (v as number) >= 0,
      'un entero mayor o igual a 0',
    ) ??
    revisar(
      sistema,
      'opciones',
      datos.opciones,
      (v) => typeof v === 'boolean',
      'true o false',
    )
  );
}

/** null si el recurso se puede cobrar en ese sistema; si no, el mensaje de error. */
export function validarRecursoCobro(
  sistema: string,
  modo: string,
  recurso?: string | null,
): string | null {
  if (modo !== 'POR_UNIDAD')
    return recurso
      ? 'recurso_cobro solo se usa con modo_cobro POR_UNIDAD'
      : null;
  if (!recurso)
    return 'Debe indicar recurso_cobro cuando el plan cobra POR_UNIDAD';
  const conocidos = CARACTERISTICAS[sistema]?.limites;
  return conocidos && !conocidos.includes(recurso)
    ? `No se puede cobrar por "${recurso}" en ${sistema}. Use: ${conocidos.join(', ')}`
    : null;
}
