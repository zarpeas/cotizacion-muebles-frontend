# Gestión comercial (HU 07)

Módulo exclusivo del administrador para configurar reglas de markup y descuentos. Las cotizaciones nuevas usan las reglas vigentes; las históricas conservan el markup y el precio guardados.

Repos: `cotizacion-muebles-frontend` + `cotizacion-backend`. Runner: `npx ng test --watch=false` / `.\mvnw.cmd test`.

## Specs

- **S1 (CA01)** — Como gerente comercial puedo registrar y actualizar reglas comerciales autorizadas. Una regla tiene: `cantidadMin`, `cantidadMax` (null = sin límite), `markup`, `aplicaDescuento`, `descuentoMinPct`, `descuentoMaxPct` y `estado`.
- **S2 (CA02)** — El sistema valida antes de guardar: `cantidadMin >= 1`; `cantidadMax` null o `>= cantidadMin`; `markup` entre 1.00 y 10.00; descuentos entre 0 y 100 con `min <= max` cuando `aplicaDescuento`; sin solapamiento entre rangos activos. Error 400 con mensaje claro.
- **S3 (CA03)** — `GET /predecir` y `POST /confirmar` usan `findReglaByCantidad` (regla activa que cubre la cantidad). Actualizar una regla no modifica `cotizacion_detalle`: `markup_aplicado`, `precio_venta_sugerido` y descuentos guardados son la foto del momento. El wizard muestra el markup/precio/descuento que devuelve el backend, no valores fijos.
- **S4** — El módulo es solo para ADMIN: ruta protegida con `adminGuard` y link del sidebar visible solo con `auth.isAdmin()`. El backend no tiene autenticación (solo `POST /api/auth/login`), por lo que el control efectivo es del frontend; se documenta como limitación.

## Tasks

- [x] T1 — Backend: DTO `ReglaMarkupDTO` con validaciones, `ReglaMarkupService` (listar, crear, actualizar, estado, solapamiento), `ReglaMarkupController` en `/api/reglas-markup`, tests de servicio.
- [x] T2 — Backend: `CotizacionResponseDTO.markupAplicado` desde la regla aplicada, y test del contrato.
- [x] T3 — Frontend: modelo `ReglaMarkup`, `ReglaMarkupService` (listar/crear/actualizar/estado).
- [x] T4 — Frontend: página `gestion-comercial` (tabla + formulario con validación), ruta admin y link en sidebar; tests.
- [x] T5 — Frontend: el wizard carga las reglas vigentes y usa `markupAplicado`, `precioVentaSugerido`, `aplicaDescuento` y descuentos del backend; etiqueta de rango dinámica; tests.

## Log

- **L1** — "perfecto ahora agrega un modulo mas solo para el usario administrador: Épica Historia de usuario Criterios de aceptación HU 07 Gestión comercial Como gerente comercial, necesito configurar las reglas de markup y los criterios de descuento, para mantener los precios sugeridos alineados con las condiciones comerciales de la organización. CA01: El gerente puede registrar o actualizar las reglas comerciales autorizadas. CA02: El sistema valida los valores permitidos antes de guardar una regla. CA03: Las reglas vigentes son utilizadas en nuevas cotizaciones sin modificar registros históricos anteriores."
- **L2 (2026-12-05)** — Implementado: backend `ReglaMarkupDTO`/`ReglaMarkupService`/`ReglaMarkupController` (`/api/reglas-markup`), validación de rangos/solapamiento/descuentos, `markupAplicado` en `CotizacionResponseDTO`; frontend `features/gestion-comercial` (lista + formulario), ruta `adminGuard`, link solo ADMIN, y wizard usando markup/precio/descuento del backend. Verificado: backend 11 tests, frontend 53/54 (solo falla el `app.spec.ts` histórico), build dev OK, `GET /api/reglas-markup` y `POST /predecir` en vivo devuelven las 3 reglas y `markupAplicado=3.5`.
