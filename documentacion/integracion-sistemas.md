# Guía de integración para sistemas externos

Esta guía explica todo lo necesario para integrar un sistema externo (por ejemplo `LOGISTICA`, `INVENTARIO`, `PLANNER` o cualquier nuevo producto) con la **API de Suscripciones**.

---

## 1. Arquitectura y modelo de integración

- **Comunicación únicamente backend-a-backend:** La API no habilita CORS a propósito. El sistema externo debe consumirla siempre desde su propio backend (nunca desde el navegador) para no exponer su `x-api-key`.
- **URL base:** `http://<host>:5010/api`
- **Documentación interactiva (Swagger):** `http://<host>:5010/api/docs`
- **Identificación de empresas:** Cada empresa se identifica de forma única por el par `(sistema, id_externo)`, donde `id_externo` es el ID que tiene esa empresa en su propio sistema guardado como **texto** (puede ser numérico como `"15"` o CUID/UUID como `"cm4abc"`).
- **Sin webhooks actualmente:** Aunque el modelo `sistemas` contempla un campo opcional `url_api`, hoy la API de Suscripciones no realiza llamadas salientes. Toda consulta es iniciada por el sistema externo (*pull*).

### Separación de responsabilidades

| Rol | Qué hace |
|---|---|
| **Administrador (Backoffice de Suscripciones)** | Registra sistemas, emite claves API, crea el catálogo de planes, contrata/modifica/da de baja suscripciones, crea periodos de cobro, registra cuotas/pagos, gestiona clientes, combos, descuentos y emite pre-recibos/recibos. |
| **Sistema externo** | Sincroniza sus empresas (`POST /api/empresas`), consulta el estado de cuenta, límites y opciones (`GET /api/estado-cuenta`), consulta datos de solo lectura de su propio sistema, y **hace cumplir los límites, opciones y avisos de mora** dentro de su propia aplicación. |

---

## 2. Paso 1: Dar de alta el sistema (Administrador)

Antes de que el sistema externo pueda consumir la API, el administrador debe registrarlo y generarle su clave.

### 2.1 Registrar el sistema

`POST /api/sistemas` *(solo administrador)*

```json
{
  "codigo": "INVENTARIO",
  "nombre": "Sistema de Inventarios y Ventas",
  "url_api": "https://api.inventario.ejemplo.com"
}
```

- `codigo`: obligatorio, único, en mayúsculas sin espacios (`^[A-Z][A-Z0-9_]{1,49}$`). No se puede cambiar después.
- `nombre`: obligatorio, máximo 150 caracteres.
- `url_api`: opcional, reservado para uso futuro.

### 2.2 Generar la clave de acceso del sistema

`POST /api/sistemas/{codigo}/clave` *(solo administrador)*

Respuesta:

```json
{
  "isSuccess": true,
  "message": "Clave generada: guárdala ahora, no se vuelve a mostrar",
  "data": {
    "codigo": "INVENTARIO",
    "clave": "<api-key-de-256-bits-en-base64url>"
  }
}
```

- La API guarda únicamente el hash SHA-256 de la clave. Si se pierde, se vuelve a invocar este endpoint (anula inmediatamente la clave anterior).
- Para revocar el acceso sin borrar el sistema: `PATCH /api/sistemas/{codigo}` con `{ "esta_activo": false }`.

### 2.3 (Opcional) Declarar límites y opciones conocidos en el código

Si se desea que la API valide estrictamente los nombres de `limites`, `opciones` y `recurso_cobro` para el nuevo sistema, se deben agregar en:

- `back/src/planes/caracteristicas.ts`
- `front/src/caracteristicas.ts` (si se usa el panel web)

Ejemplo actual:

```ts
LOGISTICA: {
  limites: ['vehiculos', 'clientes', 'viajes', 'unidades_arrastre', 'cotizaciones'],
  opciones: ['gps_activado'],
},
INVENTARIO: {
  limites: ['almacenes', 'productos', 'usuarios'],
  opciones: ['permite_peps', 'permite_ueps', 'permite_promedio'],
}
```

> Si un sistema **no** está listado en `CARACTERISTICAS`, la API acepta cualquier nombre de clave siempre que en `limites` los valores sean enteros `>= 0` y en `opciones` sean booleanos (`true`/`false`).

---

## 3. Paso 2: Cómo crear y estructurar los planes (Administrador)

Los planes del sistema se crean en el catálogo con `POST /api/planes` *(solo administrador)*. Un sistema externo puede consultarlos después con `GET /api/planes`, pero no crearlos ni editarlos.

### Campos principales de `POST /api/planes`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `sistema` | `string` | Sí | Código del sistema (ej. `"INVENTARIO"`). |
| `nombre_plan` | `string` | Sí | Nombre comercial del plan (máx. 100 caracteres, ej. `"PRO"`). |
| `descripcion` | `string` | No | Descripción interna o comercial (máx. 500 caracteres). |
| `tipo_plan` | `enum` | Sí | `"MENSUAL"` (1 mes), `"ANUAL"` (12 meses) o `"PERPETUO"` (sin fecha de fin). |
| `precio` | `number` | Sí | Precio base (`>= 0`, máx. 2 decimales). Si `modo_cobro` es `POR_UNIDAD`, es el precio por cada unidad. |
| `moneda` | `string` | No | Código de 3 letras. Por defecto `"BOB"`. |
| `modo_cobro` | `enum` | No | `"FIJO"` (por defecto) o `"POR_UNIDAD"`. |
| `recurso_cobro` | `string \| null` | Condicional | Obligatorio si `modo_cobro` es `"POR_UNIDAD"` (ej. `"vehiculos"`, `"almacenes"`). No se envía si es `"FIJO"`. |
| `limites` | `Record<string, number>` | No | Topes máximos (enteros `>= 0`). **Lo que no figure queda sin límite.** |
| `opciones` | `Record<string, boolean>` | No | Funcionalidades habilitadas (`true`/`false`). **Lo que no figure queda apagado.** |

### Ejemplos de creación de planes

**1. Plan mensual con precio fijo:**

```json
{
  "sistema": "INVENTARIO",
  "nombre_plan": "BASICO",
  "descripcion": "Hasta 2 almacenes y 500 productos",
  "tipo_plan": "MENSUAL",
  "precio": 250,
  "moneda": "BOB",
  "modo_cobro": "FIJO",
  "limites": {
    "almacenes": 2,
    "productos": 500,
    "usuarios": 5
  },
  "opciones": {
    "permite_promedio": true,
    "permite_peps": false,
    "permite_ueps": false
  }
}
```

**2. Plan mensual cobrado por unidad:**

```json
{
  "sistema": "LOGISTICA",
  "nombre_plan": "FLOTA_PRO",
  "descripcion": "Cobro por vehículo activo",
  "tipo_plan": "MENSUAL",
  "precio": 50,
  "moneda": "BOB",
  "modo_cobro": "POR_UNIDAD",
  "recurso_cobro": "vehiculos",
  "limites": {
    "vehiculos": 30
  },
  "opciones": {
    "gps_activado": true
  }
}
```

**3. Plan perpetuo (licencia única + soporte opcional al contratar):**

```json
{
  "sistema": "INVENTARIO",
  "nombre_plan": "LICENCIA_PERPETUA",
  "tipo_plan": "PERPETUO",
  "precio": 5000,
  "moneda": "BOB",
  "modo_cobro": "FIJO",
  "opciones": {
    "permite_peps": true,
    "permite_ueps": true,
    "permite_promedio": true
  }
}
```

### Reglas importantes sobre planes y contratación

- **Cambios en el catálogo no alteran contratos vigentes:** Al editar un plan (`PATCH /api/planes/:id`) o darlo de baja (`DELETE /api/planes/:id`), las empresas que ya lo contrataron conservan su copia de `limites` y su `precio_final_acordado`.
- **Contratación (`POST /api/planes-suscripcion`, solo administrador):**
  - La empresa debe existir previamente en `empresas` (creada con `POST /api/empresas`) y el plan debe pertenecer al mismo `sistema`.
  - Una empresa solo puede tener **un plan activo** por sistema.
  - Se puede negociar un `precio_final_acordado` diferente al del plan.
  - Se pueden sobrescribir `limites` (reemplaza el objeto completo del plan para esa empresa) y `opciones` (se fusiona con las del plan; si una clave se repite, gana la de la suscripción).
  - Para planes `PERPETUO`, se puede configurar `soporte_cada_meses` junto con `precio_soporte`.
- **Cobros:** El plan `MENSUAL` se paga completo en una sola cuota; `ANUAL`, `LICENCIA` y `SOPORTE` admiten pagos parciales en cuotas.

---

## 4. Paso 3: Autenticación y cabeceras para el sistema externo

Todas las peticiones que haga el backend del sistema externo deben incluir:

| Cabecera | Requerida | Descripción |
|---|---|---|
| `x-api-key` | **Siempre** | Clave generada para ese sistema. |
| `x-sistema` | **Siempre** | Código del sistema en mayúsculas (ej. `INVENTARIO`). |
| `x-usuario` | **En escritura** (`POST`, etc.) | Usuario o identificador del proceso que ejecutó la acción (auditoría, máx. 150 caracteres). En `GET` es opcional (si se omite, se registra el código del sistema). |
| `Content-Type` | En peticiones con body | `application/json`. |

### Aislamiento por sistema

Al enviar `x-sistema`, la API restringe automáticamente todas las operaciones a ese sistema:
- No hace falta enviar `sistema` en query params ni en el body de `POST /api/empresas`.
- Si se envía un `sistema` distinto al de `x-sistema`, la API responde `403 Forbidden`.

---

## 5. Paso 4: Endpoints que consume el sistema externo

Solo los endpoints marcados con `@PermitirSistema()` están abiertos para sistemas externos. Cualquier otro endpoint devuelve `403 Forbidden`.

### Resumen rápido

| Método | Ruta | Tipo | Uso principal |
|---|---|---|---|
| `POST` | `/api/empresas` | Escritura | Registrar o actualizar una empresa (upsert por `sistema + id_externo`). |
| `GET` | `/api/estado-cuenta` | Lectura | Consultar si la empresa está al día o en mora, y obtener sus `limites` y `opciones`. |
| `GET` | `/api/empresas` | Lectura | Listar empresas registradas del sistema. |
| `GET` | `/api/planes` | Lectura | Consultar el catálogo de planes activos del sistema. |
| `GET` | `/api/planes-suscripcion` | Lectura | Consultar las suscripciones activas del sistema. |
| `GET` | `/api/periodos` | Lectura | Consultar cobros/periodos (con sus descuentos, cuotas y recibos). |
| `GET` | `/api/recibos` | Lectura | Consultar pre-recibos y recibos emitidos. |

---

### 5.1 Sincronizar empresa — `POST /api/empresas`

Único endpoint de escritura habilitado para sistemas externos. Hace un **upsert** por `(sistema, id_externo)`, por lo que es seguro llamarlo cada vez que una empresa se crea o actualiza en el sistema externo sin riesgo de duplicados.

**Body:**

```json
{
  "id_externo": "emp-42",
  "nombre": "Comercial Andes SRL",
  "nit": "1029384015",
  "correo": "facturacion@andes.com",
  "telefono": "70012345",
  "esta_activo": true
}
```

- Obligatorios: `id_externo` (string, máx. 100), `nombre` (string, máx. 200).
- Opcionales: `nit` (máx. 50), `correo` (formato email válido), `telefono` (máx. 50), `esta_activo` (boolean).
- **Importante:** Si se cambia `esta_activo: false`, ya no se le podrá contratar un nuevo plan.

---

### 5.2 Consultar estado de cuenta, límites y opciones — `GET /api/estado-cuenta`

Es el endpoint central de operación diaria. Debe consultarse para saber si la empresa tiene pagos pendientes/vencidos y qué características tiene habilitadas según su plan vigente.

**Query params:**
- `id_externo` *(obligatorio)*: ID de la empresa en el sistema externo.

**Ejemplo de petición:**

```bash
curl "http://localhost:5010/api/estado-cuenta?id_externo=emp-42" \
  -H "x-api-key: <CLAVE_DEL_SISTEMA>" \
  -H "x-sistema: INVENTARIO"
```

**Ejemplo de respuesta (`200 OK`):**

```json
{
  "isSuccess": true,
  "message": "Empresa con saldo pendiente por vencer",
  "data": {
    "nivel": "POR_VENCER",
    "mostrar_banner": true,
    "bloquear": false,
    "moneda": "BOB",
    "saldo_pendiente_total": 250,
    "monto_vencido": 0,
    "cantidad_vencidos": 0,
    "dias_mora": 0,
    "proximo_vencimiento": {
      "id": 12,
      "periodo_label": "Diciembre 2026",
      "fecha_vencimiento": "2026-12-31T23:59:59.999Z",
      "saldo_pendiente": 250,
      "dias_para_vencer": 3
    },
    "periodos_pendientes": [
      {
        "id_periodo": 12,
        "tipo_cargo": "MENSUAL",
        "periodo_label": "Diciembre 2026",
        "fecha_vencimiento": "2026-12-31T23:59:59.999Z",
        "total_periodo": "250",
        "monto_pagado_acumulado": "0",
        "saldo_pendiente": "250",
        "estado": "PENDIENTE",
        "moneda": "BOB"
      }
    ],
    "suscripcion": {
      "id_plan_suscripcion": 5,
      "nombre_plan": "BASICO",
      "tipo_plan": "MENSUAL",
      "estado_plan": "ACTIVO",
      "fecha_inicio": "2026-12-01T00:00:00.000Z",
      "fecha_fin": "2026-12-31T23:59:59.999Z",
      "limites": {
        "almacenes": 2,
        "productos": 500,
        "usuarios": 5
      },
      "opciones": {
        "permite_promedio": true,
        "permite_peps": false,
        "permite_ueps": false
      }
    }
  }
}
```

**Cómo interpretar la respuesta:**
- `nivel`:
  - `"AL_DIA"`: sin saldos pendientes.
  - `"POR_VENCER"`: tiene saldos pendientes cuya fecha de vencimiento aún no pasó.
  - `"EN_MORA"`: tiene al menos un periodo vencido con saldo pendiente.
- `mostrar_banner`: `true` cuando `nivel !== "AL_DIA"`.
- `bloquear`: `true` solo si `nivel === "EN_MORA"` y la regla global `REGLAS_NEGOCIO.bloquearPorMora` está activada (actualmente `false`: la mora solo avisa).
- `suscripcion`: puede ser `null` si la empresa aún no tiene un plan contratado o fue dada de baja.
- `suscripcion.limites`: objeto clave-valor numérico. Si una clave **no aparece**, ese recurso **no tiene límite**.
- `suscripcion.opciones`: resultado combinado de `plan.opciones` + `suscripcion.opciones`. Si una clave **no aparece**, la funcionalidad está **apagada (`false`)**.
- Si la empresa no fue registrada previamente con `POST /api/empresas`, responde `404 Not Found`.

---

### 5.3 Endpoints de consulta adicionales (paginados)

Todos aceptan `page` (por defecto `1`) y `limit` (por defecto `20`, máximo `200`).

- **`GET /api/empresas`**
  - Filtros: `id_externo`, `page`, `limit`.
- **`GET /api/planes`**
  - Filtros: `page`, `limit`.
  - Útil para mostrar planes disponibles dentro del sistema externo.
- **`GET /api/planes-suscripcion`**
  - Filtros: `id_externo`, `page`, `limit`.
  - Incluye el objeto `plan` y `empresa`.
- **`GET /api/periodos`**
  - Filtros: `id_externo`, `id_plan_suscripcion`, `estado` (`PENDIENTE` | `PARCIAL` | `PAGADO` | `VENCIDO` | `ANULADO`; si se omite devuelve todos excepto `ANULADO`), `tipo_cargo` (`MENSUAL` | `ANUAL` | `LICENCIA` | `SOPORTE`), `page`, `limit`.
  - Útil para mostrar historial de cobros/pagos a la empresa.
- **`GET /api/recibos`**
  - Filtros: `id_externo`, `id_periodo`, `tipo_documento` (`PRERECIBO` | `RECIBO`), `page`, `limit`.
  - Devuelve el comprobante con `detalles` y datos de `empresa_emisora` (nombre, NIT, logo, cuentas bancarias, etc.) listos para renderizar o imprimir en el sistema externo.

---

## 6. Convenciones de respuesta, validación y errores

### 6.1 Validación estricta de entrada
La API utiliza `ValidationPipe` con `whitelist: true` y `forbidNonWhitelisted: true`.
- **Nunca envíes campos extra** que no estén definidos en el DTO del endpoint o recibirás `400 Bad Request`.

### 6.2 Formato de respuesta estándar (`ApiResponse`)
```json
{
  "isSuccess": true,
  "message": "Descripción del resultado",
  "data": { },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```
> **Atención:** Cuando falla una **regla de negocio** (por ejemplo, datos inconsistentes de dominio), la API puede devolver HTTP `200`/`201` con `"isSuccess": false`, `"data": null` y el motivo en `"message"`. Verifica siempre `response.ok && body.isSuccess`.

### 6.3 Formato de errores HTTP (`400`, `401`, `403`, `404`)
```json
{
  "statusCode": 401,
  "timestamp": "2026-12-28T20:00:00.000Z",
  "path": "/api/estado-cuenta?id_externo=emp-42",
  "message": "Clave de acceso inválida",
  "error": "Unauthorized"
}
```

| Código | Causa habitual |
|---|---|
| `400` | Falta `x-usuario` en escritura, formato inválido o campo no permitido en el body/query. |
| `401` | Falta `x-api-key`, clave inválida o sistema inactivo (`esta_activo: false`). |
| `403` | Endpoint exclusivo del administrador o intento de consultar/escribir otro `sistema`. |
| `404` | La empresa (`id_externo`) no existe todavía en la API de Suscripciones. |

---

## 7. Qué debe implementar el sistema externo (flujo recomendado)

```mermaid
sequenceDiagram
    participant Admin as Administrador
    participant Ext as Sistema Externo (Backend)
    participant API as API Suscripciones

    Note over Admin,API: Configuración inicial (una sola vez)
    Admin->>API: POST /api/sistemas (crea código de sistema)
    Admin->>API: POST /api/sistemas/{codigo}/clave (obtiene x-api-key)
    Admin->>API: POST /api/planes (crea catálogo de planes)

    Note over Ext,API: Alta / edición de empresa
    Ext->>API: POST /api/empresas (id_externo, nombre, ...)
    Admin->>API: POST /api/planes-suscripcion (contrata plan)

    Note over Ext,API: Operación diaria
    Ext->>API: GET /api/estado-cuenta?id_externo=...
    API-->>Ext: nivel, mostrar_banner, bloquear, limites, opciones
    Note over Ext: Muestra aviso/bloquea y hace cumplir limites y opciones
```

### Checklist de implementación en el sistema externo

1. **Variables de entorno en el backend externo:**
   - `SUSCRIPCIONES_API_URL` (ej. `http://suscripciones:5010/api`)
   - `SUSCRIPCIONES_API_KEY` (clave secreta emitida por el administrador)
   - `SUSCRIPCIONES_SISTEMA` (código registrado, ej. `INVENTARIO`)
2. **Cliente HTTP centralizado:**
   - Adjunta automáticamente `x-api-key`, `x-sistema` y, en llamadas de escritura, `x-usuario`.
   - Valida tanto el status HTTP como `body.isSuccess`.
3. **Sincronización de empresas:**
   - Al crear o editar una empresa en el sistema externo, llamar a `POST /api/empresas` con `id_externo` como string.
   - Ejecutar una sincronización inicial para las empresas ya existentes antes de contratarles planes.
4. **Consulta y caché de `GET /api/estado-cuenta`:**
   - Cachear la respuesta por empresa durante un tiempo corto (ej. 1 a 5 minutos) para evitar latencia excesiva en cada request.
   - Definir una política ante fallos de red/timeout (ej. permitir operar temporalmente con el último estado cacheado o en modo degradado).
   - Manejar el caso `suscripcion === null` (empresa creada pero aún sin plan contratado).
5. **Aplicación de reglas de negocio:**
   - **Banner / bloqueo:** Si `mostrar_banner === true`, exponer el mensaje, `saldo_pendiente_total` y `proximo_vencimiento` a tu frontend. Si `bloquear === true`, restringir las operaciones según tu política de acceso.
   - **Límites:** Antes de crear un recurso limitado (ej. un vehículo, almacén, usuario o producto), verificar si la clave existe en `suscripcion.limites`; si existe, validar `cantidadActual < limites[recurso]`. Si la clave no existe, no hay tope.
   - **Opciones (feature flags):** Leer `Boolean(suscripcion?.opciones?.[clave])` para habilitar o ocultar módulos/funcionalidades.
6. **Sección de facturación/comprobantes (opcional):**
   - Exponer a tus usuarios un endpoint propio en tu backend que consuma `GET /api/periodos?id_externo=...` y `GET /api/recibos?id_externo=...` para mostrarles su historial de pagos y recibos sin exponer nunca la `x-api-key` al navegador.

---

## 8. Consideraciones y alcance actual

- **Planes `POR_UNIDAD`:** Actualmente la cantidad de unidades a facturar (`cantidad_unidades`) se indica manualmente al crear cada periodo desde el administrador (`POST /api/periodos`). En una fase futura, la API podrá consultar automáticamente `url_api` del sistema externo.
- **Bloqueo por mora:** Controlado centralmente en `back/src/cobros/reglas-negocio.ts` (`bloquearPorMora: false` por defecto). Conviene que el sistema externo ya respete el campo `bloquear` que devuelve `GET /api/estado-cuenta` para que, cuando se active el bloqueo, no requiera cambios adicionales.
