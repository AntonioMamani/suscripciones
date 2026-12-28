import { useState } from 'react';
import { apiRequest } from '@/shared/api/client';
import { Cabecera, Campo, Contenido, Formulario } from '@/shared/components/ui';
import { useDatos, useEnviar, usePanel } from '@/shared/context/PanelContext';
import type { EmpresaEmisora } from '../types';

type Clave = Exclude<keyof EmpresaEmisora, 'id_empresa_emisora'>;

const GRUPOS: Array<{ titulo: string; campos: Array<[Clave, string]> }> = [
  {
    titulo: 'Tu empresa',
    campos: [
      ['nombre', 'Nombre'],
      ['nit', 'NIT o CI'],
      ['direccion', 'Dirección'],
      ['subtitulo', 'Subtítulo'],
    ],
  },
  {
    titulo: 'Contacto',
    campos: [
      ['telefono', 'Teléfono'],
      ['correo', 'Correo'],
      ['web', 'Sitio web'],
    ],
  },
  {
    titulo: 'Para que te paguen',
    campos: [
      ['formas_pago', 'Formas de pago'],
      ['banco', 'Banco'],
      ['nro_cuenta', 'Número de cuenta'],
      ['titular_cuenta', 'Titular de la cuenta'],
    ],
  },
  {
    titulo: 'Pie del recibo',
    campos: [
      ['firma', 'Quién firma'],
      ['eslogan', 'Eslogan o nota'],
      ['logo', 'Dirección del logo'],
    ],
  },
];
const OBLIGATORIOS: Clave[] = ['nombre', 'nit', 'direccion'];

export function EmisoraView() {
  const { datos, error, recargar } = useDatos(async (auth) => {
    try {
      const res = await apiRequest<EmpresaEmisora>(auth, 'GET', '/empresas-emisoras/activa');
      return { emisora: res.data };
    } catch (err) {
      // La primera vez no hay ninguna: no es un fallo, hay que llenarla.
      if (err instanceof Error && err.message === 'No hay empresa emisora activa')
        return { emisora: null };
      throw err;
    }
  });
  return (
    <>
      <Cabecera titulo="Datos del recibo" detalle="Lo que sale impreso en cada recibo." />
      <Contenido error={error} cargando={!datos} onReintentar={recargar}>
        {datos && <Datos actual={datos.emisora} onGuardado={recargar} />}
      </Contenido>
    </>
  );
}

function Datos(props: { actual: EmpresaEmisora | null; onGuardado: () => Promise<void> }) {
  const { notificar } = usePanel();
  const { enviar, enviando } = useEnviar();
  // Solo lo que se tocó: así una recarga no borra lo que se está escribiendo.
  const [cambios, setCambios] = useState<Partial<Record<Clave, string>>>({});

  async function guardar() {
    if (Object.keys(cambios).length === 0) {
      notificar('ok', 'No hay cambios que guardar');
      return;
    }
    if (await enviar('PUT', '/empresas-emisoras/activa', cambios)) {
      await props.onGuardado();
      setCambios({});
    }
  }

  return (
    <Formulario onEnviar={guardar} enviando={enviando} boton="Guardar">
      {!props.actual && (
        <div className="aviso">Llena estos datos para poder registrar pagos y emitir recibos.</div>
      )}
      <div className="columnas">
        {GRUPOS.map((g) => (
          <section key={g.titulo} className="caja relleno">
            <h2>{g.titulo}</h2>
            {g.campos.map(([clave, nombre]) => {
              const obligatorio = OBLIGATORIOS.includes(clave);
              return (
                <Campo key={clave} nombre={nombre}>
                  <input
                    type={clave === 'correo' ? 'email' : 'text'}
                    placeholder={obligatorio ? undefined : 'Opcional'}
                    value={cambios[clave] ?? props.actual?.[clave] ?? ''}
                    onChange={(e) => setCambios({ ...cambios, [clave]: e.target.value })}
                    required={obligatorio}
                  />
                </Campo>
              );
            })}
          </section>
        ))}
      </div>
    </Formulario>
  );
}
