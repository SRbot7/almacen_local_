# Resumen de la Integracion del Sistema

## Contexto

Este repositorio no representa el sistema principal completo de almacen. Es una integracion local y operativa de un sistema que ya existe y funciona en otro repositorio o entorno.

Su funcion actual es cubrir procesos de almacen de forma autonoma en sitio, con una base local, una interfaz web simple y capacidades operativas adicionales como OCR de facturas y calculo de requisiciones.

## Rol de Este Repositorio Dentro del Ecosistema

Este proyecto actua como un nodo local alrededor del sistema maestro.

Responsabilidades actuales:

- Catalogo local de productos.
- Registro de movimientos de inventario.
- Entradas manuales, salidas y ajustes.
- Entrada por factura en lote.
- OCR de facturas con sugerencia de productos.
- Calculo operativo de requisiciones para MTTO y LIMPIEZA.

La lectura correcta no es "crear el sistema desde cero", sino entender como esta integracion convive con el sistema central y como debe evolucionar para sincronizarse mejor con el ecosistema existente.

## Arquitectura Actual

### Backend

- Node.js con Express.
- API REST local para productos, movimientos y usuarios.
- Estructura por capas: routes, controllers, services, repositories.
- Conexion a PostgreSQL local.
- Manejo de cargas de archivos para productos y facturas.
- OCR con Tesseract para leer imagenes de factura.

### Frontend

- Frontend estatico servido por el mismo backend.
- Interfaz operativa unica para:
  - alta y edicion de productos,
  - consulta y filtrado,
  - movimientos manuales,
  - procesamiento OCR,
  - entrada por factura,
  - requisiciones e impresion/exportacion.

### Base de Datos

Modelo principal:

- `usuarios`
- `productos`
- `movimientos`

El sistema conserva trazabilidad basica porque cada movimiento guarda stock anterior y stock nuevo.

## Flujos Operativos Que Ya Resuelve

### 1. Gestion de productos

- Alta, edicion y eliminacion.
- Imagen por producto.
- Clasificacion por area, categoria, unidad y ubicacion.
- Sugerencia automatica de codigo por area y categoria.

### 2. Movimientos de inventario

- Entradas.
- Salidas.
- Ajustes directos de stock.
- Actualizacion transaccional para evitar inconsistencias.

### 3. Entrada por factura

- Captura manual en lote por referencia y proveedor.
- Resolucion del producto por codigo o por nombre aproximado.
- Aplicacion parcial con lineas aceptadas y rechazadas.

### 4. OCR de factura

- Carga de imagen.
- Extraccion de texto con Tesseract.
- Parseo preliminar de lineas.
- Intento de relacionar cada linea con productos existentes.
- Generacion de sugerencias para revision antes de aplicar la entrada.

### 5. Requisiciones operativas

- Calculo de faltantes con base en stock actual, minimo y deseado.
- Foco actual en areas MTTO y LIMPIEZA.
- Salida lista para impresion, PDF o texto compartible por WhatsApp.

## Fortalezas Tecnicas Actuales

- El nucleo de inventario ya es funcional.
- La logica de stock usa transacciones y bloqueos para consistencia.
- La API ya esta separada por capas, lo que facilita evolucionarla.
- El OCR ya esta integrado como apoyo operativo real.
- El sistema puede correr localmente sin depender de una arquitectura compleja.

## Limitaciones Actuales

- No hay autenticacion real integrada al flujo.
- No hay autorizacion por roles aplicada sobre la API.
- El frontend concentra mucha logica en un solo archivo.
- Las requisiciones se calculan, pero no se persisten como entidad de negocio.
- El OCR corre en el mismo backend web, lo que puede limitar escalabilidad.
- No se observa aun una capa formal de sincronizacion con el sistema principal.

## Preguntas Clave Para La Integracion Futura

Para planear bien la siguiente fase hay que definir esto primero:

1. Cual sistema sera la fuente oficial de verdad para productos, stock, usuarios y movimientos.
2. Que datos deben sincronizarse del sistema central hacia esta integracion local.
3. Que datos deben generarse localmente y luego enviarse al sistema central.
4. Si esta aplicacion debe funcionar como modo offline-first, cache local o sucursal conectada.
5. Como se resolveran conflictos de sincronizacion y duplicidad.
6. Que eventos requieren trazabilidad completa: facturas, requisiciones, ajustes, salidas y altas de producto.

## Evolucion Recomendada Por Fases

### Fase 1. Estabilizacion local

- Integrar autenticacion.
- Aplicar roles y permisos reales.
- Agregar pruebas a movimientos y stock.
- Modularizar frontend.

### Fase 2. Formalizacion operativa

- Persistir requisiciones como entidad.
- Relacionar movimientos con usuario autenticado.
- Mejorar validaciones y auditoria.

### Fase 3. Integracion con sistema maestro

- Definir contratos de API o sincronizacion.
- Sincronizar catalogos y movimientos.
- Registrar origen de cada evento.
- Manejar colas, reintentos y conflictos.

### Fase 4. Expansion

- Reportes y BI.
- Integracion con compras o ERP.
- Notificaciones reales.
- App movil o captura en piso.
- OCR desacoplado como servicio o proceso en background.

## Conclusión

Este repositorio debe entenderse como una integracion local funcional del sistema principal de almacen. Ya resuelve operacion real y no solo presentacion o prototipo. La prioridad futura no es rehacer la base, sino endurecerla y conectarla correctamente con el sistema maestro para que ambos convivan con reglas claras de sincronizacion, trazabilidad y responsabilidad operativa.