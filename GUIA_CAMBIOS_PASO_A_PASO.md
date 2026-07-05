# Guia de cambios paso a paso - Almacen SHP1

Este documento te ayuda a integrar nuevas modificaciones sin romper lo que ya funciona.

## 1) Antes de tocar codigo

1. Define el cambio en una frase.
   Ejemplo: "Agregar filtro de stock bajo por area".
2. Define el resultado esperado.
   Ejemplo: "Ver solo productos con stock_actual <= stock_minimo".
3. Define donde impacta.
   - Frontend (vista/formulario/tablas)
   - Backend API (ruta/controlador/servicio/repositorio)
   - Base de datos (tabla/campo/indice)

## 2) Crea una rama por cambio (recomendado)

```bash
git checkout -b feat/filtro-stock-bajo
```

## 3) Mapa rapido del proyecto

- Backend entrada: backend/src/app.js
- Rutas API: backend/src/routes/
- Controladores: backend/src/controllers/
- Reglas de negocio: backend/src/services/
- SQL y acceso DB: backend/src/repositories/
- Conexion DB: backend/src/config/db.js
- Script DB local: backend/src/config/initDb.js
- Esquema base: database/init.sql
- UI: frontend/index.html
- Logica UI: frontend/app.js
- Estilos: frontend/styles.css

## 4) Flujo de implementacion por capas

### A) Si el cambio solo es visual

1. Edita frontend/index.html y/o frontend/styles.css
2. Si hay comportamiento, edita frontend/app.js
3. Recarga navegador con Ctrl+F5
4. Valida que guardar producto y movimiento siga funcionando

### B) Si el cambio agrega logica de formulario

1. Frontend: capturar nuevo campo (index.html)
2. Frontend: enviar dato a API (app.js)
3. Backend: validar dato (services)
4. Backend: guardar dato (repositories)
5. SQL: agregar columna si aplica (migracion)

### C) Si el cambio toca inventario/stock

1. Hacer cambio en service de movimientos o productos
2. Mantener transaccion para evitar inconsistencias
3. Probar entrada, salida y ajuste
4. Verificar en DB que stock y movimientos coincidan

## 5) Comandos de trabajo diario

Desde raiz del proyecto:

```bash
npm --prefix backend run db:init
npm --prefix backend run dev
```

## 6) Checklist de validacion (obligatorio)

1. Health OK: http://localhost:3001/health
2. Crear producto desde UI
3. Registrar movimiento entrada
4. Registrar movimiento salida
5. Validar datos en DBeaver (productos y movimientos)
6. Revisar consola del navegador sin errores
7. Revisar terminal backend sin errores

## 7) Patron para cambios de base de datos

No edites solo database/init.sql cuando el sistema ya este en uso.
Usa migraciones nuevas.

1. Crea carpeta: database/migrations
2. Crea archivo con fecha y descripcion
   Ejemplo: 2026-07-04_add_columna_proveedor.sql
3. Contenido con ALTER TABLE/CREATE INDEX
4. Ejecuta en local primero
5. Si pasa, aplica en servidor

## 8) Plantilla de prueba manual por feature

### Feature:

### Escenario 1:
- Dado:
- Cuando:
- Entonces:

### Escenario 2:
- Dado:
- Cuando:
- Entonces:

### Resultado final:
- OK / Error
- Evidencia (captura o query SQL)

## 9) Como pasar cambios al servidor Linux sin romper produccion

1. Probar completo en local
2. Subir cambios al repo
3. En servidor: actualizar codigo
4. Aplicar migraciones DB
5. Reiniciar proceso PM2 del modulo
6. Validar endpoint health y flujo principal
7. Si falla, rollback rapido (codigo + DB)

## 10) Regla de oro

Cambios chicos, validaciones rapidas y despliegues por etapas.
Asi escalas el sistema sin perder control.
