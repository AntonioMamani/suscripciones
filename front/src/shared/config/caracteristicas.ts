/**
 * Límites y opciones que el back reconoce por sistema.
 * Copia de back/src/planes/caracteristicas.ts: si cambia allá, cambia aquí.
 * Un sistema que no está acepta cualquier nombre.
 */
export const CARACTERISTICAS: Record<string, { limites: string[]; opciones: string[] }> = {
  LOGISTICA: {
    limites: ['vehiculos', 'clientes', 'viajes', 'unidades_arrastre', 'cotizaciones'],
    opciones: ['gps_activado'],
  },
  INVENTARIO: {
    limites: ['almacenes', 'productos', 'usuarios'],
    opciones: ['permite_peps', 'permite_ueps', 'permite_promedio'],
  },
};
