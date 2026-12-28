export interface EmpresaEmisora {
  id_empresa_emisora?: number;
  nombre: string;
  subtitulo: string | null;
  nit: string;
  direccion: string;
  telefono: string | null;
  correo: string | null;
  web: string | null;
  firma: string | null;
  eslogan: string | null;
  formas_pago: string | null;
  titular_cuenta: string | null;
  nro_cuenta: string | null;
  banco: string | null;
  logo: string | null;
}
