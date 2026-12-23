# Mesa QA en Google Apps Script

Tablero de Incidentes / Mejoras que se abre desde un link. Los datos se guardan en la hoja de Google "Mesa QA - Datos".

## Instalación
1. En script.google.com, crear un proyecto "Mesa QA" y mostrar `appsscript.json` desde "Configuración del proyecto".
2. Pegar `Codigo.gs`, `Fuentes.gs`, `Index.html` y `Metricas.html` (archivos HTML llamados `Index` y `Metricas`) y `appsscript.json`.
3. En "Propiedades del script", cargar `TRELLO_BOARD` con el código del tablero de Permiso de Construcción: lo que va después de `/b/` en su link.
4. Ejecutar `instalar` y aceptar los permisos.
5. Implementar como "Aplicación web": se ejecuta como el usuario que accede, con acceso para cualquier persona con cuenta de Google.

## Usuarios
Agregar mail, nombre y rol (QA o Desarrollo) en la pestaña "Usuarios" y compartir la hoja como Editor. No compartir el proyecto de Apps Script.

## Trello
1. Cargar `TRELLO_KEY` y `TRELLO_TOKEN` en las propiedades del script. Nunca en el código.
2. Ejecutar `probarTrello`.
3. Crear un activador de `sincronizarTrello` cada 5 minutos.

| Trello | Mesa |
|---|---|
| To Do, Backlog, Doing | Falló |
| Testing | Revision |
| Testing con la etiqueta de aprobado por QA | Validado |
| Done | Sigue Validado |

"Pendiente", "Bloqueado" y "Desestimado" se eligen a mano y no mueven la card. Desarrollo no puede validar ni desestimar.

Los reportes sin card muestran "N/A" y su estado se cambia a mano.

## Pruebas
`node apps-script/pruebas/prueba.js` ejecuta las reglas con Google y Trello simulados.

## Comentarios
En "Acciones", QA y Desarrollo agregan comentarios. Cada persona edita solo los propios. Se guardan en la pestaña "Comentarios".

## Dashboard
Es "Métricas QA TESI" dentro de la Mesa. `Metricas.html` es su código y `Fuentes.gs` indica qué planillas lee. Cada persona necesita permiso de Lector en esas planillas.

## Actividad
Solo para el rol QA: ingresos, cambios y comentarios, con un resumen por persona. Los ingresos se guardan en la pestaña "Ingresos". Quien tiene acceso a la hoja también puede ver esas pestañas.

## Qué se carga acá
- Solo fallos y mejoras. Los casos de prueba y los casos validados se registran en el Excel del proyecto.
- Para cargar directamente en la hoja, agregar una fila en "Reportes" con Proyecto, Funcionalidad, Descripción, Criticidad (Crítica, Alta, Media o Baja), Tipo (Bug o Mejora) y, si hay, Evidencia. Dejar ID vacío: `sincronizarTrello` completa N°, "Falló", fechas y card.
- Las cards de Permiso de Construcción que están en Testing, sin aprobar y sin reporte, entran solas en "Revision" como "Requerimiento", o como Bug o Mejora si el título empieza con [Bug] o [Propuesta de mejora].

`Fuentes.gs` y `demo.html` no están en el repositorio porque tienen datos internos. Se guardan en la copia local del proyecto.
