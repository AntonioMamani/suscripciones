import { useState } from 'react';
import { apiRequest } from '@/shared/api/client';
import { Campo, Formulario, MasOpciones } from '@/shared/components/ui';
import { mensajeDe } from '@/shared/context/PanelContext';
import type { AuthConfig } from '@/shared/types/api';

export function EntrarView(props: { usuario: string; onEntrar: (auth: AuthConfig) => void }) {
  const [clave, setClave] = useState('');
  const [usuario, setUsuario] = useState(props.usuario);
  const [sistema, setSistema] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    const auth = {
      apiKey: clave.trim(),
      usuario: usuario.trim(),
      sistema: sistema.trim().toUpperCase(),
    };
    setEnviando(true);
    setError('');
    try {
      await apiRequest(auth, 'GET', '/empresas?limit=1');
      props.onEntrar(auth);
    } catch (err) {
      setError(mensajeDe(err));
      setEnviando(false);
    }
  }

  return (
    <main className="entrada">
      <div className="caja">
        <div>
          <h1>Suscripciones</h1>
          <p className="suave">Cobros de todos tus sistemas.</p>
        </div>
        <Formulario onEnviar={entrar} enviando={enviando} boton="Entrar">
          <Campo nombre="Clave" ayuda="La de administrador. Está en back/.env.clave-admin">
            <input
              type="password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              autoFocus
              required
            />
          </Campo>
          <Campo nombre="Tu nombre" ayuda="Queda anotado en lo que hagas">
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
          </Campo>
          <MasOpciones>
            <Campo
              nombre="Entrar como un sistema"
              ayuda="Solo para probar la clave de un sistema. Si eres administrador, déjalo vacío"
            >
              <input
                value={sistema}
                onChange={(e) => setSistema(e.target.value.toUpperCase())}
                placeholder="LOGISTICA"
              />
            </Campo>
          </MasOpciones>
          {error && (
            <div className="aviso mal" role="alert">
              {error}
            </div>
          )}
        </Formulario>
      </div>
    </main>
  );
}
