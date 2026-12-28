-- CreateTable
CREATE TABLE "sistemas" (
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "url_api" TEXT,
    "api_key_hash" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "sistemas_pkey" PRIMARY KEY ("codigo")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id_cliente" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "nit" TEXT,
    "correo" TEXT,
    "telefono" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id_cliente")
);

-- CreateTable
CREATE TABLE "empresas" (
    "id_empresa" SERIAL NOT NULL,
    "sistema" TEXT NOT NULL,
    "id_cliente" INTEGER,
    "id_externo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nit" TEXT,
    "correo" TEXT,
    "telefono" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "empresas_pkey" PRIMARY KEY ("id_empresa")
);

-- CreateTable
CREATE TABLE "planes" (
    "id_plan" SERIAL NOT NULL,
    "sistema" TEXT NOT NULL,
    "nombre_plan" TEXT NOT NULL,
    "descripcion" TEXT,
    "tipo_plan" TEXT NOT NULL DEFAULT 'MENSUAL',
    "duracion_meses" INTEGER,
    "precio" DECIMAL(12,2) NOT NULL,
    "moneda" TEXT NOT NULL DEFAULT 'BOB',
    "modo_cobro" TEXT NOT NULL DEFAULT 'FIJO',
    "recurso_cobro" TEXT,
    "limites" JSONB,
    "opciones" JSONB,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "planes_pkey" PRIMARY KEY ("id_plan")
);

-- CreateTable
CREATE TABLE "planes_suscripcion" (
    "id_plan_suscripcion" SERIAL NOT NULL,
    "id_empresa" INTEGER NOT NULL,
    "id_plan" INTEGER NOT NULL,
    "fecha_inicio" TIMESTAMP(3) NOT NULL,
    "fecha_fin" TIMESTAMP(3),
    "precio_final_acordado" DECIMAL(12,2) NOT NULL,
    "soporte_cada_meses" INTEGER,
    "precio_soporte" DECIMAL(12,2),
    "estado_plan" TEXT NOT NULL,
    "limites" JSONB,
    "opciones" JSONB,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "planes_suscripcion_pkey" PRIMARY KEY ("id_plan_suscripcion")
);

-- CreateTable
CREATE TABLE "combos" (
    "id_combo" SERIAL NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "fecha_fin" TIMESTAMP(3),
    "motivo_fin" TEXT,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,

    CONSTRAINT "combos_pkey" PRIMARY KEY ("id_combo")
);

-- CreateTable
CREATE TABLE "descuentos_plan" (
    "id_descuento_plan" SERIAL NOT NULL,
    "id_plan_suscripcion" INTEGER NOT NULL,
    "id_combo" INTEGER,
    "nombre" TEXT NOT NULL,
    "tipo_descuento" TEXT NOT NULL DEFAULT 'PORCENTAJE',
    "valor" DECIMAL(12,2) NOT NULL,
    "aplica_a" TEXT NOT NULL DEFAULT 'TODOS',
    "limite_periodos" INTEGER NOT NULL DEFAULT 1,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "descuentos_plan_pkey" PRIMARY KEY ("id_descuento_plan")
);

-- CreateTable
CREATE TABLE "periodos" (
    "id_periodo" SERIAL NOT NULL,
    "id_plan_suscripcion" INTEGER NOT NULL,
    "tipo_cargo" TEXT NOT NULL,
    "fecha_inicio_periodo" TIMESTAMP(3) NOT NULL,
    "fecha_fin_periodo" TIMESTAMP(3),
    "fecha_vencimiento" TIMESTAMP(3),
    "cantidad_unidades" INTEGER NOT NULL DEFAULT 1,
    "precio_unitario" DECIMAL(12,2) NOT NULL,
    "subtotal_periodo" DECIMAL(12,2) NOT NULL,
    "descuento_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_periodo" DECIMAL(12,2) NOT NULL,
    "monto_pagado_acumulado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "saldo_pendiente" DECIMAL(12,2) NOT NULL,
    "moneda" TEXT NOT NULL DEFAULT 'BOB',
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "observaciones" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "periodos_pkey" PRIMARY KEY ("id_periodo")
);

-- CreateTable
CREATE TABLE "descuentos_periodo" (
    "id_descuento_periodo" SERIAL NOT NULL,
    "id_periodo" INTEGER NOT NULL,
    "id_descuento_plan" INTEGER,
    "nro_aplicacion" INTEGER,
    "motivo" TEXT NOT NULL,
    "tipo_descuento" TEXT NOT NULL DEFAULT 'PORCENTAJE',
    "valor" DECIMAL(12,2) NOT NULL,
    "monto_descontado" DECIMAL(12,2) NOT NULL,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "descuentos_periodo_pkey" PRIMARY KEY ("id_descuento_periodo")
);

-- CreateTable
CREATE TABLE "cuotas" (
    "id_cuota" SERIAL NOT NULL,
    "id_periodo" INTEGER NOT NULL,
    "nro_cuota" INTEGER NOT NULL,
    "fecha_pago" TIMESTAMP(3) NOT NULL,
    "metodo_pago" TEXT NOT NULL,
    "monto_pagado" DECIMAL(12,2) NOT NULL,
    "saldo_pendiente_resultante" DECIMAL(12,2) NOT NULL,
    "nro_comprobante_pago" TEXT,
    "observaciones" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "cuotas_pkey" PRIMARY KEY ("id_cuota")
);

-- CreateTable
CREATE TABLE "recibos" (
    "id_recibo" SERIAL NOT NULL,
    "id_empresa_emisora" INTEGER NOT NULL,
    "id_periodo" INTEGER NOT NULL,
    "id_cuota" INTEGER,
    "tipo_documento" TEXT NOT NULL,
    "nro_recibo" TEXT NOT NULL,
    "fecha_emision" TIMESTAMP(3) NOT NULL,
    "monto_total" DECIMAL(12,2) NOT NULL,
    "moneda" TEXT NOT NULL DEFAULT 'BOB',
    "estado" TEXT NOT NULL DEFAULT 'EMITIDO',
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "recibos_pkey" PRIMARY KEY ("id_recibo")
);

-- CreateTable
CREATE TABLE "recibos_detalles" (
    "id_detalle_recibo" SERIAL NOT NULL,
    "id_recibo" INTEGER NOT NULL,
    "descripcion" TEXT NOT NULL,
    "unidades" INTEGER NOT NULL DEFAULT 1,
    "precio_unitario" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "recibos_detalles_pkey" PRIMARY KEY ("id_detalle_recibo")
);

-- CreateTable
CREATE TABLE "empresas_emisoras" (
    "id_empresa_emisora" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "subtitulo" TEXT,
    "nit" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "telefono" TEXT,
    "correo" TEXT,
    "web" TEXT,
    "firma" TEXT,
    "eslogan" TEXT,
    "formas_pago" TEXT,
    "titular_cuenta" TEXT,
    "nro_cuenta" TEXT,
    "banco" TEXT,
    "logo" TEXT,
    "esta_activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,
    "fecha_eliminacion" TIMESTAMP(3),
    "usuario_eliminacion" TEXT,

    CONSTRAINT "empresas_emisoras_pkey" PRIMARY KEY ("id_empresa_emisora")
);

-- CreateTable
CREATE TABLE "correlativos" (
    "id_correlativo" SERIAL NOT NULL,
    "entidad" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "nro_correlativo" INTEGER NOT NULL DEFAULT 0,
    "abreviatura" TEXT NOT NULL,
    "imprimir_formato" TEXT NOT NULL,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuario_registro" TEXT NOT NULL,
    "fecha_modificacion" TIMESTAMP(3),
    "usuario_modificacion" TEXT,

    CONSTRAINT "correlativos_pkey" PRIMARY KEY ("id_correlativo")
);

-- CreateIndex
CREATE INDEX "empresas_id_cliente_idx" ON "empresas"("id_cliente");

-- CreateIndex
CREATE UNIQUE INDEX "empresas_sistema_id_externo_key" ON "empresas"("sistema", "id_externo");

-- CreateIndex
CREATE INDEX "planes_sistema_esta_activo_idx" ON "planes"("sistema", "esta_activo");

-- CreateIndex
CREATE INDEX "planes_suscripcion_id_empresa_esta_activo_idx" ON "planes_suscripcion"("id_empresa", "esta_activo");

-- CreateIndex
CREATE INDEX "planes_suscripcion_id_plan_idx" ON "planes_suscripcion"("id_plan");

-- CreateIndex
CREATE INDEX "combos_id_cliente_estado_idx" ON "combos"("id_cliente", "estado");

-- CreateIndex
CREATE INDEX "descuentos_plan_id_combo_idx" ON "descuentos_plan"("id_combo");

-- CreateIndex
CREATE INDEX "descuentos_plan_id_plan_suscripcion_esta_activo_idx" ON "descuentos_plan"("id_plan_suscripcion", "esta_activo");

-- CreateIndex
CREATE INDEX "periodos_id_plan_suscripcion_tipo_cargo_fecha_inicio_period_idx" ON "periodos"("id_plan_suscripcion", "tipo_cargo", "fecha_inicio_periodo");

-- CreateIndex
CREATE INDEX "periodos_estado_fecha_vencimiento_idx" ON "periodos"("estado", "fecha_vencimiento");

-- CreateIndex
CREATE INDEX "descuentos_periodo_id_periodo_esta_activo_idx" ON "descuentos_periodo"("id_periodo", "esta_activo");

-- CreateIndex
CREATE INDEX "descuentos_periodo_id_descuento_plan_esta_activo_idx" ON "descuentos_periodo"("id_descuento_plan", "esta_activo");

-- CreateIndex
CREATE INDEX "cuotas_id_periodo_esta_activo_nro_cuota_idx" ON "cuotas"("id_periodo", "esta_activo", "nro_cuota");

-- CreateIndex
CREATE UNIQUE INDEX "recibos_id_cuota_key" ON "recibos"("id_cuota");

-- CreateIndex
CREATE UNIQUE INDEX "recibos_nro_recibo_key" ON "recibos"("nro_recibo");

-- CreateIndex
CREATE INDEX "recibos_id_periodo_tipo_documento_esta_activo_idx" ON "recibos"("id_periodo", "tipo_documento", "esta_activo");

-- CreateIndex
CREATE INDEX "recibos_detalles_id_recibo_idx" ON "recibos_detalles"("id_recibo");

-- CreateIndex
CREATE UNIQUE INDEX "correlativos_entidad_anio_key" ON "correlativos"("entidad", "anio");

-- AddForeignKey
ALTER TABLE "empresas" ADD CONSTRAINT "empresas_sistema_fkey" FOREIGN KEY ("sistema") REFERENCES "sistemas"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empresas" ADD CONSTRAINT "empresas_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes" ADD CONSTRAINT "planes_sistema_fkey" FOREIGN KEY ("sistema") REFERENCES "sistemas"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_suscripcion" ADD CONSTRAINT "planes_suscripcion_id_empresa_fkey" FOREIGN KEY ("id_empresa") REFERENCES "empresas"("id_empresa") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_suscripcion" ADD CONSTRAINT "planes_suscripcion_id_plan_fkey" FOREIGN KEY ("id_plan") REFERENCES "planes"("id_plan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "combos" ADD CONSTRAINT "combos_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descuentos_plan" ADD CONSTRAINT "descuentos_plan_id_plan_suscripcion_fkey" FOREIGN KEY ("id_plan_suscripcion") REFERENCES "planes_suscripcion"("id_plan_suscripcion") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descuentos_plan" ADD CONSTRAINT "descuentos_plan_id_combo_fkey" FOREIGN KEY ("id_combo") REFERENCES "combos"("id_combo") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_id_plan_suscripcion_fkey" FOREIGN KEY ("id_plan_suscripcion") REFERENCES "planes_suscripcion"("id_plan_suscripcion") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descuentos_periodo" ADD CONSTRAINT "descuentos_periodo_id_periodo_fkey" FOREIGN KEY ("id_periodo") REFERENCES "periodos"("id_periodo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descuentos_periodo" ADD CONSTRAINT "descuentos_periodo_id_descuento_plan_fkey" FOREIGN KEY ("id_descuento_plan") REFERENCES "descuentos_plan"("id_descuento_plan") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cuotas" ADD CONSTRAINT "cuotas_id_periodo_fkey" FOREIGN KEY ("id_periodo") REFERENCES "periodos"("id_periodo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibos" ADD CONSTRAINT "recibos_id_empresa_emisora_fkey" FOREIGN KEY ("id_empresa_emisora") REFERENCES "empresas_emisoras"("id_empresa_emisora") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibos" ADD CONSTRAINT "recibos_id_periodo_fkey" FOREIGN KEY ("id_periodo") REFERENCES "periodos"("id_periodo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibos" ADD CONSTRAINT "recibos_id_cuota_fkey" FOREIGN KEY ("id_cuota") REFERENCES "cuotas"("id_cuota") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibos_detalles" ADD CONSTRAINT "recibos_detalles_id_recibo_fkey" FOREIGN KEY ("id_recibo") REFERENCES "recibos"("id_recibo") ON DELETE CASCADE ON UPDATE CASCADE;

-- Agregado a mano (Prisma no lo soporta en el esquema): un solo plan activo por empresa
CREATE UNIQUE INDEX "planes_suscripcion_un_activo_por_empresa" ON "planes_suscripcion"("id_empresa") WHERE "esta_activo";
