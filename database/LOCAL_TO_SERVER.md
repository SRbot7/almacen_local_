# Flujo recomendado: local -> servidor Linux

## 1) Desarrollo local (laboratorio)

1. Configura variables en `backend/.env`:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

2. Inicializa la base local desde Node (sin psql):

```bash
cd backend
npm run db:init
```

3. Levanta API local:

```bash
npm run dev
```

## 2) Preparar integracion al servidor

La recomendacion es **no compartir una sola base fisica** entre bitacora y almacen al inicio.

- Opcion segura inicial: misma instancia PostgreSQL en servidor, pero **schema separado** (`somo_almacen`) o base separada (`almacen_prod`).
- Integracion por API: el sistema de bitacora consume endpoints de almacen cuando necesite movimientos/stock.

## 3) Migrar cambios de estructura

No hagas cambios manuales directos en produccion.

- Mantener SQL versionado en carpeta `database/migrations`.
- Aplicar primero en local, luego en staging, luego en produccion.

## 4) Promocion a Linux

1. Subir codigo a repo.
2. En servidor Linux: `git pull` en carpeta del modulo.
3. Configurar `.env` de produccion para apuntar a DB del servidor.
4. Ejecutar inicializacion/migraciones.
5. Levantar proceso con PM2.

Ejemplo PM2:

```bash
pm2 start src/app.js --name almacen-local-api
pm2 save
```

## 5) Integracion con sistema actual

Patron recomendado:

- Bitacora sigue operando como hoy.
- Almacen expone API propia.
- Un modulo de orquestacion consulta ambas APIs para dashboard unificado.

Asi evitas romper el sistema que ya funciona.

## 6) Backups y rollback

En servidor, antes de cada despliegue:

- backup logico de la DB (pg_dump)
- etiqueta de version en git
- script de rollback de migracion

---

Resumen: desarrolla y valida local, versiona SQL, despliega por etapas y conecta por API. Es la forma mas estable para integrar con tu sistema de bitacora.
