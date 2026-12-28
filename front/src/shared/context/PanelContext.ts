import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '@/shared/api/client';
import type { ApiResponse, AuthConfig } from '@/shared/types/api';

export interface Confirmacion {
  titulo: string;
  texto?: string;
  boton: string;
  /** Si está, se pide un texto opcional y se devuelve. */
  pedirTexto?: string;
}

interface Panel {
  auth: AuthConfig;
  /** false = se entró con la clave de un sistema: solo puede consultar. */
  esAdmin: boolean;
  notificar: (tipo: 'ok' | 'err', mensaje: string) => void;
  /** null si se cancela; si no, el texto escrito (vacío cuando no se pide). */
  confirmar: (c: Confirmacion) => Promise<string | null>;
  ir: (ruta: string) => void;
}

export const PanelContext = createContext<Panel | null>(null);

export function usePanel(): Panel {
  const panel = useContext(PanelContext);
  if (!panel) throw new Error('usePanel se usa dentro de <App>');
  return panel;
}

export const mensajeDe = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Carga datos y los vuelve a pedir al regresar a la ventana. Descarta respuestas viejas. */
export function useDatos<T>(cargar: (auth: AuthConfig) => Promise<T>, clave = '') {
  const { auth } = usePanel();
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const turno = useRef(0);
  const funcion = useRef(cargar);
  funcion.current = cargar;

  const recargar = useCallback(async () => {
    const mio = ++turno.current;
    try {
      const nuevos = await funcion.current(auth);
      if (mio !== turno.current) return;
      setDatos(nuevos);
      setError('');
    } catch (err) {
      if (mio === turno.current) setError(mensajeDe(err));
    }
  }, [auth]);

  useEffect(() => {
    setDatos(null);
    setError('');
    void recargar();
    const alVolver = () => void recargar();
    window.addEventListener('focus', alVolver);
    return () => {
      turno.current++;
      window.removeEventListener('focus', alVolver);
    };
  }, [recargar, clave]);

  return { datos, error, recargar };
}

/** Envía un cambio, avisa el resultado y evita el doble clic. Devuelve null si falló. */
export function useEnviar() {
  const { auth, notificar } = usePanel();
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  async function enviar<T>(
    metodo: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    ruta: string,
    cuerpo?: unknown,
  ): Promise<ApiResponse<T> | null> {
    if (ocupado.current) return null;
    ocupado.current = true;
    setEnviando(true);
    try {
      const res = await apiRequest<T>(auth, metodo, ruta, cuerpo);
      notificar('ok', res.message);
      return res;
    } catch (err) {
      notificar('err', mensajeDe(err));
      return null;
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }
  return { enviar, enviando };
}
