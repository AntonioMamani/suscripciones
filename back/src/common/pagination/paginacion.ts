export interface PaginacionMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Siempre pagina (20 por defecto): aquí se juntan los datos de todos los sistemas. */
export function resolverPagina(query: { page?: number; limit?: number }) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export function construirMeta(
  total: number,
  page: number,
  limit: number,
): PaginacionMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
