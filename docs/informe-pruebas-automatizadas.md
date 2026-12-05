# Informe: pruebas automatizadas del cotizador de muebles

**Fecha:** 5 de diciembre de 2026
**Repositorios:** `cotizacion-backend`, `cotizacion-muebles-frontend`, `cotizador-ml`
**Alcance:** inventario y evidencia de las pruebas automatizadas encontradas en el código.

---

## 1. Pregunta: ¿Qué encontré sobre las pruebas automatizadas?

Encontré pruebas automatizadas en el backend, en el frontend y en el servicio de ML.

### 1.1 Resumen

| Repositorio | Runner / librerías | Cantidad | Estado |
|---|---|---|---|
| Backend (`main`) | JUnit 5 + Mockito | **66 pruebas** | Pasan |
| Backend (`feat/gestion-comercial`) | JUnit 5 + Mockito | **14 pruebas** | Pasan |
| Frontend | Vitest + Angular Testing | **53 pruebas** (11 archivos) | Pasan |
| ML | pytest + FastAPI TestClient | **12 pruebas** (2 archivos) | Pasan |

> Las 66 pruebas del backend están en la rama `main`. La rama `feat/gestion-comercial` salió de un commit anterior al PR de seguridad, por eso solo contiene las 14 pruebas nuevas (reglas comerciales, contrato ML y conservación del costo).

---

## 2. Backend — Spring Boot (JUnit 5 + Mockito)

### 2.1 Evidencia por funcionalidad

| Funcionalidad | Prueba | Archivo y línea |
|---|---|---|
| Acceso anónimo a un endpoint de administración | `anonymousRequestToAdminEndpointIsUnauthorized` | `config/SecurityConfigTest.java:31` |
| Un asesor no puede listar usuarios | `asesorCannotListUsers` | `config/SecurityConfigTest.java:37` |
| Un administrador sí puede listar usuarios | `adminCanListUsers` | `config/SecurityConfigTest.java:43` |
| Aceptar estimaciones según rol | `anonymousCannotAcceptAQuote`, `asesorCanAcceptAQuote`, `adminCanAcceptAQuote` | `config/CotizacionAceptarSecurityTest.java:40,46,77` |
| Dashboard según rol | `anonymousCannotLoadDashboard`, `asesorCanLoadDashboard`, `adminCanLoadDashboard` | `config/DashboardSecurityTest.java:34,40,53` |
| CSRF (cookie y login) | `csrfEndpointReturnsTheCookieToken`, `loginWithCookieTokenPassesCsrfCheck` | `config/CsrfCookieIntegrationTest.java:32,44` |
| Precio sugerido = costo redondeado × markup | `calculaElPrecioSugeridoDesdeElCostoYaRedondeado` | `service/CotizacionCalculoServiceTest.java:45` |
| El precio no se multiplica por la cantidad | `guardaPrecioSugeridoSinMultiplicarPorCantidad` | `service/CotizacionComandoServiceGuardarTest.java:155` |
| No se confía en precios enviados por el navegador | `ignoraLosValoresDeCostoYPrecioQueEnviaElWizard` | `service/CotizacionComandoServiceGuardarTest.java:56` |
| Alta y actualización de la estimación | `guardaLosValoresDelServidorCuandoElClienteNoEnviaPrecios`, `guardaUnitarioYTotalAlActualizar` | `service/CotizacionComandoServiceGuardarTest.java:75,91` |
| Se conserva el costo original del ML al reestimar | `reestimaGuardandoElNuevoMontoYConservandoElMlHistorico` | `service/CotizacionComandoServiceGuardarTest.java:120` |
| El asesor que cancela/acepta queda asignado | `cancelarAsignaLaCotizacionAlUsuarioQueCancela`, `aceptarAsignaLaCotizacionAlUsuarioQueAcepta` | `service/CotizacionComandoServiceResponsableTest.java:43,63` |
| La identidad sale del usuario autenticado | `usaElIdDelPrincipalAutenticadoParaGuardar` | `service/CotizacionServiceAccesoTest.java:43` |
| Se reutiliza la predicción de la sesión | `reutilizaLaPrediccionParaLaMismaEntrada`, `rechazaConfirmarSinPrediccionPrevia` | `service/PrediccionSesionServiceTest.java:18,29` |
| Reglas comerciales: rangos, solapamiento y descuentos | `rechazaRangoInvertido`, `rechazaSolapamientoConUnaReglaActiva`, `permiteRangosAdyacentes`, `rechazaDescuentoInvertido`, `noPermiteDesactivarLaUltimaReglaActiva` | `service/ReglaMarkupServiceTest.java:36-122` |
| Contrato del request al ML (16 campos) | `armaExactamenteElContratoCanonicoParaElMl` | `service/CotizacionCalculoServiceTest.java:64` (rama `feat/gestion-comercial`) |
| Conservación de `costo_fabricacion_uni` | `reestimarConservaElCostoOriginalEnCostoFabricacionUni` | `service/CotizacionComandoServiceTest.java:35` (rama `feat/gestion-comercial`) |

### 2.2 Cómo se ejecuta

```bash
cd cotizacion-backend
./mvnw test          # Windows: .\mvnw.cmd test
```

Resultado observado en la rama `feat/gestion-comercial`:

```
Tests run: 14, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

En `main` el conjunto es más amplio (66 pruebas), porque incluye las de seguridad, CSRF, acceso por rol y precios.

---

## 3. Frontend — Angular (Vitest)

### 3.1 Evidencia por funcionalidad

| Funcionalidad | Prueba | Archivo y línea |
|---|---|---|
| Sesión: cookie en requests de API | `sends the session cookie on API requests` | `core/services/auth.service.spec.ts:31` |
| Cierre de sesión en el cliente | `cierra la sesión en el cliente sin llamar al backend` | `core/services/auth.service.spec.ts:41` |
| Listado: columna de usuario asignado | `muestra la columna con el usuario asignado de cada cotización` | `features/cotizaciones/pages/lista-cotizaciones/lista-cotizaciones.spec.ts:60` |
| Filtro por usuario asignado (ADMIN) | `filtra por usuario asignado cuando el rol es ADMIN` | `.../lista-cotizaciones.spec.ts:72` |
| Filtro por usuario asignado (asesor) | `habilita el filtro de usuario asignado también para el asesor` | `.../lista-cotizaciones.spec.ts:96` |
| Acciones según el estado | `solo ofrece rechazar mientras la cotización esté pendiente` | `.../lista-cotizaciones.spec.ts:137` |
| Terminología “estimación” en la lista | `usa estimación en el título y en los textos de la lista` | `.../lista-cotizaciones.spec.ts:148` |
| Detalle: costo estimado vigente | `muestra el monto editado como costo estimado vigente, sin total` | `.../detalle-cotizacion/detalle-cotizacion.spec.ts:127` |
| Detalle: precio = costo unitario × markup | `calcula el precio sugerido como costo unitario por markup` | `.../detalle-cotizacion.spec.ts:103` |
| Detalle: terminología “estimación” | `usa estimación en los botones de aceptar y rechazar` | `.../detalle-cotizacion.spec.ts:154` |
| Wizard: no envía precios calculados y sí el usuario de la sesión | `no envía precios calculados al confirmar y sí el usuario de la sesión` | `.../wizard-cotizacion/wizard-cotizacion.spec.ts:325` |
| Wizard: título “Nueva estimación” | `titula el flujo como Nueva estimación` | `.../wizard-cotizacion.spec.ts:365` |
| Wizard: casilleros según el tipo de puerta | `envía cantidadCasilleros en 0 cuando el tipo de puerta no es sin puerta` | `.../services/wizard-state.service.spec.ts:115` |
| Wizard: markup y descuento de la regla vigente | `usa el markup y el descuento de la regla vigente para la cantidad` | `.../wizard-state.service.spec.ts:155` |
| Gestión comercial: alta de reglas | `registra una regla válida sin descuento`, `registra el descuento cuando aplica` | `features/gestion-comercial/pages/gestion-comercial/gestion-comercial.spec.ts:57,83` |
| Gestión comercial: validación | `no guarda si la cantidad máxima es menor que la mínima` | `.../gestion-comercial.spec.ts:111` |
| Servicio de reglas (CRUD) | `lista`, `crea`, `actualiza`, `cambia el estado` | `features/gestion-comercial/services/regla-markup.service.spec.ts:34-57` |

### 3.2 Cómo se ejecuta

```bash
cd cotizacion-muebles-frontend
npx ng test --watch=false
```

Resultado observado:

```
Test Files  11 passed (11)
Tests       53 passed (53)
```

El scaffold `src/app/app.spec.ts` se corrigió para verificar el `<router-outlet>` que renderiza el componente raíz (antes esperaba un `<h1>` del template de Angular CLI y fallaba). La suite quedó en verde.

---

## 4. ML — pytest

### 4.1 Evidencia por funcionalidad

| Funcionalidad | Prueba | Archivo |
|---|---|---|
| Prioridad del kg enviado por el usuario | `test_kg_del_usuario_tiene_prioridad` | `tests/test_predecir.py` |
| Peso estimado por modelo o geometría | `test_sin_kg_usa_el_modelo_o_la_geometria` | `tests/test_predecir.py` |
| Catálogo histórico (devuelve el costo guardado) | `test_el_catalogo_devuelve_el_costo_historico` | `tests/test_predecir.py` |
| El texto manda sobre los campos de conteo | `test_el_texto_manda_sobre_los_campos_de_conteo` | `tests/test_predecir.py` |
| El peso crece con el tamaño | `test_el_peso_crece_con_el_tamano` | `tests/test_predecir.py` |
| Sin puerta toma los casilleros | `test_sin_puerta_toma_los_casilleros` | `tests/test_predecir.py` |
| Healthcheck | `test_health_responde_ok` | `tests/test_api.py` |
| Contrato HTTP de 16 campos | `test_predecir_acepta_el_contrato_de_16_campos` | `tests/test_api.py` |
| Respeta el kg enviado | `test_predecir_respeta_el_kg_enviado` | `tests/test_api.py` |
| Rechaza techo fuera de rango (422) | `test_predecir_rechaza_techo_fuera_de_rango` | `tests/test_api.py` |
| Rechaza dimensión inválida (422) | `test_predecir_rechaza_dimension_invalida` | `tests/test_api.py` |
| Rechaza falta de cerradura (422) | `test_predecir_rechaza_falta_de_cerradura` | `tests/test_api.py` |

### 4.2 Cómo se ejecuta

```bash
cd cotizador-ml
python -m pytest tests -q
```

Resultado observado:

```
12 passed, 1 warning in 2.46s
```

El warning es de Starlette sobre `httpx`; no afecta el resultado.

---

## 5. Hallazgos y observaciones

1. **Las pruebas de seguridad están en `main`, no en la rama nueva.** Si se revisa `feat/gestion-comercial` se ven 14 pruebas; las 66 (incluidas seguridad, CSRF y precios) están en `main`.
2. **La suite del frontend está en verde: 53/53.** El scaffold `app.spec.ts` se corrigió para verificar el `router-outlet`.
3. **No existe un test de “historial de estimaciones”** con ese nombre. Lo que está cubierto es el **listado** (`lista-cotizaciones`) y el **detalle** (`detalle-cotizacion`).
4. **El repo del ML incorporó 12 pruebas con pytest** (`tests/test_predecir.py` y `tests/test_api.py`): prioridad del peso, catálogo histórico, precedencia del texto, escalado del peso, contrato HTTP y validaciones 422.
5. **Cobertura funcional:** el backend prueba reglas de negocio (precio, markup, acceso, persistencia, conservación del costo) y el frontend prueba la interacción (sesión, filtros, acciones por estado, terminología, formularios y validaciones).

---

## 6. Enlaces de evidencia

- **Backend — pruebas en `main`:**
  https://github.com/zarpeas/cotizacion-backend/tree/main/src/test/java/com/cotizacion/cotizacion_backend
- **Backend — pruebas nuevas en `feat/gestion-comercial`:**
  https://github.com/zarpeas/cotizacion-backend/tree/feat/gestion-comercial/src/test
- **Frontend — código y specs:**
  https://github.com/zarpeas/cotizacion-muebles-frontend/tree/security/hardening-auth-pricing/src/app
- **Frontend — specs de cotizaciones:**
  https://github.com/zarpeas/cotizacion-muebles-frontend/tree/security/hardening-auth-pricing/src/app/features/cotizaciones
- **ML — pruebas:**
  https://github.com/zarpeas/cotizador-ml/tree/feat/ml-solo-paso2/tests

---

## 7. Preguntas adicionales

> Este documento responde la pregunta sobre pruebas automatizadas. Si el cuestionario incluye más preguntas, se agregan debajo con la misma estructura: enunciado, respuesta y evidencia (archivo, línea y enlace).

*(Pendiente de completar.)*
