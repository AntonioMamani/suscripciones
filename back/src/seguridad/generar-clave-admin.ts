import { generarClave } from './clave';

const { clave, huella } = generarClave();
console.log(
  `Clave (guárdala en el back que administra, no se vuelve a mostrar):\n${clave}\n`,
);
console.log(`Para el .env de este back:\nADMIN_API_KEY_HASH=${huella}`);
