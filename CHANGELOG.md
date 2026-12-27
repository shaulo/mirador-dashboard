# Cambios

## 0.37.2-preview — candidato de actualización (27 de diciembre de 2026)

- Demostración meteorológica animada en la portada: siete estados, día y noche, con efectos reales de Mirador.
- Documentación actualizada tras validar la instalación, retirada y reinstalación de 0.37.1-preview mediante Marketplace.
- Bump de versión sin cambios funcionales en el recurso, con el fin de verificar actualización reversible y conservación de configuraciones.
- La prueba de actualización real desde Marketplace queda pendiente.

## 0.37.1-preview — candidato de prepublicación (26–27 de diciembre de 2026)

- Birdseye nativo: selección explícita de entidad y visualización continua; compatibilidad con configuraciones anteriores.
- Migración y revisión: reasignación explícita de referencias de imagen, deduplicación y descarga, revisión de entidades y bloqueo de mandos tras importar.
- Mantiene las mejoras anteriores en asistente, plano 3D, animaciones, fachada, energía y tarjeta En marcha.
- Paquete local: documentación, imágenes de catálogo incluidas en JS, ejemplos y manifiesto de integridad.

### Validaciones anteriores del mismo JS
- Instalación manual limpia, actualización, reversión y retirada en HAOS de pruebas.
- Birdseye y selección de entidades Frigate en el asistente con MQTT/Frigate configurados.
- Importación de origen ficticio, subida y reasignación reales de una imagen repetida, persistencia tras recarga y descarga idéntica.
- 158 pruebas lógicas y ensayos visuales/simulados registrados previamente.

También se ha comprobado una nueva detección real, con miniatura y actualización automática sin recargar, y el ensayo de cámaras ampliado (58 comprobaciones en Chrome). Posteriormente se verificó el instalador de Marketplace en la VM; siguen pendientes la estabilidad prolongada del vídeo y la migración de una instalación doméstica completa. No se accionaron mandos físicos durante las pruebas de migración.

### Preparación de licencia
- GPL-3.0-only confirmada para código e ilustraciones genéricas. Se incorporan avisos de licencia a fuente y recurso; sin cambios funcionales respecto al JS probado.

- Autor público confirmado: Shaulo. Se añade al README y a los avisos de autoría. El cuerpo ejecutable del recurso se conserva intacto; solo cambia el comentario inicial.
