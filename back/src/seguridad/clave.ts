import { createHash, randomBytes, timingSafeEqual } from 'crypto';

/** Clave al azar de 256 bits: por ser imposible de adivinar basta guardar su SHA-256. */
export function generarClave(): { clave: string; huella: string } {
  const clave = randomBytes(32).toString('base64url');
  return { clave, huella: huellaDe(clave) };
}

export function huellaDe(clave: string): string {
  return createHash('sha256').update(clave).digest('hex');
}

/** Compara en tiempo constante. Sin huella guardada nunca coincide. */
export function claveCoincide(
  clave: string,
  huella: string | null | undefined,
): boolean {
  if (!huella || !/^[0-9a-f]{64}$/i.test(huella)) return false;
  return timingSafeEqual(
    Buffer.from(huellaDe(clave), 'hex'),
    Buffer.from(huella, 'hex'),
  );
}
