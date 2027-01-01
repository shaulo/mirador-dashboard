# Migración y actualización segura

1. Exporta el JSON de cada tarjeta principal y descarga las imágenes propias por separado desde el editor. Conserva además una copia de Home Assistant.
2. Instala la versión candidata en una instancia de pruebas o cambia la URL del recurso existente tras conservar la versión anterior; nunca registres ambas versiones simultáneamente.
3. Importa el JSON en una tarjeta principal nueva. Revisa las entidades ausentes; reasigna lecturas e imágenes, pero no vincules automáticamente los mandos.
4. Aplica al borrador, guarda y recarga. Verifica imágenes, geometrías, entidades y cámaras con los mandos bloqueados.
5. Solo después de comprobar físicamente cada control existente, decide si desactivar el modo revisión en el editor. No sustituyas protecciones del equipo.
6. Si necesitas volver atrás, recupera la URL anterior y, si cambió el formato, la copia de configuración compatible. Para retirar el recurso, quita antes las tarjetas que lo usan; no borres imágenes compartidas, entidades ni automatizaciones.

El JSON no incluye los archivos de imagen. El selector multimedia puede subir archivos al elegirlos aunque luego canceles el borrador. Nunca publiques copias de una vivienda real.

## Actualización por Marketplace

El recorrido desde el repositorio personalizado instalado hasta `v0.37.10-preview` ya se comprobó en Home Assistant OS 2026.12.4. Antes de actualizar, exporta la configuración y comprueba que puedes recuperar las imágenes propias; conserva una copia del sistema. Abre Ajustes → Marketplace → Mirador Dashboard, comprueba la etiqueta exacta de destino y actualiza. No elijas un hash de commit como sustituto de una release. Recarga el navegador para que utilice el nuevo recurso y revisa Inicio, Consumos, cámaras, mandos (sin accionarlos) y las tarjetas independientes. No registres dos recursos estándar de Mirador simultáneamente.

**Rollback:** usa el selector de versión de Marketplace cuando esté disponible para reinstalar la release anterior. Si la tarjeta no carga, verifica el recurso registrado, recarga y restaura la copia compatible solo si es necesario. La copia de Mirador no incluye imágenes ni automatizaciones. Si hay dudas, conserva los archivos y no borres entidades.

En la VM de pruebas, la actualización de 0.37.2-preview a 0.37.10-preview conservó exactamente la configuración exportada, incluido el bloqueo de mandos. Desde una tarjeta vacía se creó y guardó una vista nueva con el asistente y entidades reales. Se comprobó además la exportación y restauración en el borrador de la tarjeta de prueba, sin alterar la vista existente; el bloqueo de mandos se conservó. Se comprobó la retirada del paquete desde Marketplace, el error esperado al faltar el recurso tras una recarga sin caché y la reinstalación de 0.37.10-preview: un único recurso registrado, configuración exactamente igual y mandos bloqueados. Se conservó una copia local de la VM y no se borraron paneles. Se recuperó el directo Birdseye nativo en la VM y en Mirador tras ajustar el latido en reposo a 1 FPS y reiniciar Frigate, manteniendo el modo Movimiento. No se garantiza aún estabilidad prolongada ni todas las combinaciones de versiones y navegadores.
