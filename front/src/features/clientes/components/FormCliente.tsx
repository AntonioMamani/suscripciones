import { useState } from 'react';
import { Campo, Formulario, Ventana } from '@/shared/components/ui';
import { useEnviar } from '@/shared/context/PanelContext';
import type { Cliente } from '../types';

interface Props {
  cliente?: Cliente;
  onCerrar: () => void;
  onGuardado: (c: Cliente) => void;
}

export function FormCliente({ cliente, onCerrar, onGuardado }: Props) {
  const { enviar, enviando } = useEnviar();
  const [nombre, setNombre] = useState(cliente?.nombre ?? '');
  const [nit, setNit] = useState(cliente?.nit ?? '');
  const [telefono, setTelefono] = useState(cliente?.telefono ?? '');
  const [correo, setCorreo] = useState(cliente?.correo ?? '');

  async function guardar() {
    const cuerpo = {
      nombre: nombre.trim(),
      // null borra el dato; el back no acepta textos vacíos
      nit: nit.trim() || null,
      telefono: telefono.trim() || null,
      correo: correo.trim() || null,
    };
    const res = cliente
      ? await enviar<Cliente>('PATCH', `/clientes/${cliente.id_cliente}`, cuerpo)
      : await enviar<Cliente>('POST', '/clientes', cuerpo);
    if (res?.data) onGuardado(res.data);
  }

  return (
    <Ventana titulo={cliente ? 'Editar cliente' : 'Nuevo cliente'} onCerrar={onCerrar}>
      <Formulario
        onEnviar={guardar}
        enviando={enviando}
        boton={cliente ? 'Guardar' : 'Crear cliente'}
        onCancelar={onCerrar}
      >
        <Campo nombre="Nombre">
          <input
            maxLength={200}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoFocus
            required
          />
        </Campo>
        <Campo nombre="NIT">
          <input
            maxLength={50}
            placeholder="Opcional"
            value={nit}
            onChange={(e) => setNit(e.target.value)}
          />
        </Campo>
        <Campo nombre="Teléfono">
          <input
            maxLength={50}
            placeholder="Opcional"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
          />
        </Campo>
        <Campo nombre="Correo">
          <input
            type="email"
            placeholder="Opcional"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </Campo>
      </Formulario>
    </Ventana>
  );
}
