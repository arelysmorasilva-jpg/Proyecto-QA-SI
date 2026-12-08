# Mesa QA

Aplicación local de QA para los proyectos TESI. Reemplaza la planilla de Drive de cada proyecto:

- **Nuevo caso**: alta y edición manual de casos de prueba, con el próximo ID de cada serie sugerido y validación de campos obligatorios.
- **Pasos del trámite TESI**: cada caso tiene su paso (Info general, Paso 1 a 6, Backoffice). El importador lo deduce del ID y el título; Casos se filtra por paso y Resumen muestra el avance de cada paso.
- **Retests**: al validar o marcar como fallida una observación que estaba en Revisión se suma un retest y se guarda la fecha, igual que en la planilla.
- **Identidad TESI y tema**: colores y tipografía de TESI San Isidro, enlaces al ambiente QA, backoffice, Trello, planilla y evidencias, y botón de modo claro u oscuro que se recuerda en el navegador.
- **Casos de prueba**: se marca el resultado con un clic, con trámite, ejecutor y evidencia. Cada ejecución queda guardada (los retests no pisan el resultado anterior).
- **Reporte QA**: bugs, mejoras y requerimientos con su card de Trello. Cada reporte lleva la funcionalidad afectada, tipo, criticidad, causa, caso vinculado, descripción, evidencia y observaciones QA. Se cargan con "Nuevo reporte" o desde un caso con "Reportar bug o propuesta de mejora" (el mismo formulario); los casos marcados como Falló que todavía no tienen reporte aparecen arriba para reportarlos.
- **Observaciones**: N° automático, card de Trello creada con la plantilla de QA y link guardado.
- **Trello**: cada 5 minutos se lee la lista de cada card. El ESTADO DEV sale de esa lista (ver `config/trello.ts`) y, cuando la card llega a una lista "Listo", la observación pasa a **Revision** para el retest. Desarrollo trabaja solo en Trello.
- **Looker Studio**: la app reescribe la hoja de Google **QA_TESI_Datos** (pestañas Proyectos, Casos, Ejecuciones, Observaciones), que es la fuente del dashboard.

Solo la usa QA. Corre en una computadora del equipo y se abre desde otras de la misma red en `http://<ip-de-esa-pc>:3000`.

## Instalación

Requisitos: Node.js 22 o superior y git.

```powershell
git clone https://github.com/arelysmorasilva-jpg/Proyecto-QA-SI.git
cd Proyecto-QA-SI
npm install
copy .env.example .env
```

Completá `.env` (ver más abajo) y después:

```powershell
npm run db:init
npm run seed
```

## Importar la planilla actual

1. En Google Sheets: Archivo › Descargar › Microsoft Excel (.xlsx).
2. Guardala en la carpeta `importar/` (no se sube a git).
3. Ejecutá:

```powershell
npm run importar -- importar/TESIQA_Permiso_de_Construccion_2026.xlsx
```

El importador lee la hoja **Casos E2E** por nombre de columna, carga los casos y la tabla Observaciones adicionales, y lista las filas para revisar: casos sin prioridad, casos con ESTADO QA vacío cuyo estado estaba en ESTADO DE DESARROLLO, tickets sin link. Se puede correr de nuevo: actualiza por ID de caso y N° de observación.

## Uso diario

```powershell
npm run dev:todo
```

Levanta la app en `http://localhost:3000` y la sincronización con Trello. Por separado: `npm run dev` (solo la app) y `npm run sync` (solo la sincronización).

## Configuración (.env)

| Variable | Para qué |
| --- | --- |
| `TRELLO_API_KEY`, `TRELLO_TOKEN` | Crear cards y leer listas. La cuenta que genera el token tiene que ser **miembro del tablero** (hoy falta para SSPU-V3). Se generan en https://trello.com/power-ups/admin. |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Cuenta de servicio de Google Cloud con las APIs de Drive y Sheets habilitadas. Compartí con su email la carpeta de evidencias y la hoja QA_TESI_Datos como Editor. |
| `DASHBOARD_URL` | Dirección del dashboard de QA. Si está, aparece "Dashboard" en el menú y "Abrir dashboard" en Resumen. |
| `QA_TESI_DATOS_SHEET_ID` | ID de la hoja que lee Looker Studio. Creala con las pestañas Proyectos, Casos, Ejecuciones y Observaciones. |
| `PROYECTO_*` | Datos del proyecto inicial que carga `npm run seed`. |

Sin Trello o Google configurados la app funciona igual: registra todo localmente y avisa qué no pudo enviar.

## Seguridad

El repositorio es público. Nunca se suben `.env`, la carpeta `data/` (la base SQLite con datos de trámites) ni las planillas de `importar/`; están en `.gitignore`.

Copia de seguridad: copiá `data/mesa-qa.db` a la carpeta de Drive del equipo una vez por día.

## Estructura

```
app/            pantallas: casos, observaciones, resumen, y acciones (acciones.ts)
config/trello.ts  qué ESTADO DEV corresponde a cada lista de Trello
lib/trello.ts   API de Trello y plantilla de las cards
lib/google.ts   evidencias en Drive y escritura de QA_TESI_Datos
lib/sync.ts     sincronización de Trello
lib/exportar.ts reescritura de QA_TESI_Datos
jobs/sync.ts    proceso que sincroniza cada 5 minutos
prisma/         modelo de datos y migraciones
scripts/        importador de planillas y carga inicial
```

## Próximos pasos

- Aviso de cards parecidas antes de crear una nueva (evitar duplicados).
- Selector de proyecto en la barra superior cuando haya más de uno.
