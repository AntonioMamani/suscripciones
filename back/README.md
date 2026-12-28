# API de suscripciones

Planes, cobros y recibos de todos los sistemas (LOGISTICA, PLANNER, INVENTARIO...).

## Arrancar

```bash
npm install
cp .env.example .env        # completar DATABASE_URL
npm run clave:admin         # la huella va en .env; la clave se guarda aparte
npx prisma migrate deploy
npm run datos:ejemplo       # opcional; solo en una base local vacía
npm run start:dev
```

Documentación de los endpoints: http://localhost:5010/api/docs
Cabeceras: `x-api-key` siempre y `x-usuario` al escribir.

## Reglas

- Una empresa tiene un solo plan activo por sistema.
- `clientes` une las empresas de un mismo cliente en los distintos sistemas.
- Un combo da un descuento por sistema, limitado a N periodos (`limite_periodos`). Cuenta periodos, no
  meses: en un plan anual, 2 periodos son 2 años.
- El descuento se aplica a los periodos que se creen después del combo.
- Si se da de baja uno de los sistemas, el combo finaliza y los otros pierden el descuento que les
  quedaba. Los periodos ya creados no cambian.
- El plan mensual se paga entero, en una sola cuota.
