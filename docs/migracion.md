# Migración y actualización segura

1. Exporta el JSON de cada tarjeta principal y descarga las imágenes propias por separado desde el editor. Conserva además una copia de Home Assistant.
2. Instala la versión candidata en una instancia de pruebas o cambia la URL del recurso existente tras conservar la versión anterior; nunca registres ambas versiones simultáneamente.
3. Importa el JSON en una tarjeta principal nueva. Revisa las entidades ausentes; reasigna lecturas e imágenes, pero no vincules automáticamente los mandos.
4. Aplica al borrador, guarda y recarga. Verifica imágenes, geometrías, entidades y cámaras con los mandos bloqueados.
5. Solo después de comprobar físicamente cada control existente, decide si desactivar el modo revisión en el editor. No sustituyas protecciones del equipo.
6. Si necesitas volver atrás, recupera la URL anterior y, si cambió el formato, la copia de configuración compatible. Para retirar el recurso, quita antes las tarjetas que lo usan; no borres imágenes compartidas, entidades ni automatizaciones.

El JSON no incluye los archivos de imagen. El selector multimedia puede subir archivos al elegirlos aunque luego canceles el borrador. Nunca publiques copias de una vivienda real.

En Marketplace, cuando esté disponible, utiliza el recurso instalado por el propio gestor y no dupliques el registro manual. Este procedimiento de Marketplace todavía no se ha ensayado.
