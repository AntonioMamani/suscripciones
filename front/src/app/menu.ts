/** soloAdmin: el back no deja entrar ahí con la clave de un sistema. */
export const MENU: Array<{
  grupo: string;
  secciones: Array<{ ruta: string; nombre: string; soloAdmin?: boolean }>;
}> = [
  {
    grupo: 'Cobrar',
    secciones: [
      { ruta: 'cobros', nombre: 'Cobros' },
      { ruta: 'estado', nombre: 'Estado de cuenta' },
      { ruta: 'recibos', nombre: 'Recibos' },
    ],
  },
  {
    grupo: 'Clientes',
    secciones: [
      { ruta: 'clientes', nombre: 'Clientes', soloAdmin: true },
      { ruta: 'empresas', nombre: 'Empresas' },
      { ruta: 'suscripciones', nombre: 'Suscripciones' },
      { ruta: 'combos', nombre: 'Combos y promociones', soloAdmin: true },
    ],
  },
  {
    grupo: 'Catálogo',
    secciones: [
      { ruta: 'planes', nombre: 'Planes' },
      { ruta: 'sistemas', nombre: 'Sistemas', soloAdmin: true },
      { ruta: 'emisora', nombre: 'Datos del recibo', soloAdmin: true },
    ],
  },
];
