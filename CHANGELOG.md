# Cambios

## 1.0.0 — propuesta de primera edición estable

- Base funcional de 0.37.10-preview, con el mismo formato de configuración y copias.
- Validación de actualización, retirada y reinstalación desde Marketplace en una VM; verificación de recuperación de Birdseye nativo tras ajuste del latido y reinicio de Frigate.
- Documentación actualizada: migración, diagnóstico de cámaras y canal privado de informes de vulnerabilidades.
- Sin cambios funcionales en las tarjetas; identificador de versión actualizado. Las once suites de navegador pasaron de nuevo (datos simulados). La compilación local 1.0.0 se verificó en Home Assistant OS 2026.12.4: versión visible en el editor, lectura de entidades reales, navegación y bloqueo de mandos. Pendiente comprobar la instalación de 1.0.0 desde Marketplace tras su publicación y observar la estabilidad prolongada del vídeo.

## 0.37.10-preview — consumos ilustrados cuadrados (31 de diciembre de 2026)

- Las imágenes de consumo se muestran en cuadrados de esquinas suavemente redondeadas, en tarjetas independientes e integradas.
- Se conservan el indicador de potencia, el borde activo, los nombres y los tamaños adaptables a la pantalla. Sin cambios en entidades, energía diaria ni mandos.

## 0.37.9-preview — sensores compactos (29 de diciembre de 2026)

- El progreso y los sensores se alinean debajo de la ilustración; las cámaras conservan su columna e independencia.
- Nuevo tamaño de datos relativo a la ilustración (100 %, 85 %, 70 % o 55 %), con adaptación para pantallas estrechas.
- 37 comprobaciones específicas de impresora y 161 pruebas generales superadas con datos simulados.

## 0.37.8-preview — impresora, datos debajo (29 de diciembre de 2026)

- La imagen de la impresora y las cámaras se mantienen arriba; progreso, tiempos, temperaturas y cabezales quedan debajo a todo ancho, incluso con medios reducidos.
- Se conservan tamaños independientes, vídeo continuo y confirmación de alimentación. El mismo diseño se usa en las tarjetas integradas e independientes.
- 36 comprobaciones específicas de impresora y 161 pruebas generales superadas con datos simulados.

## 0.37.7-preview — distribución adaptable (28 de diciembre de 2026)

- La sección con una sola tarjeta usa todo el ancho disponible; los tamaños ajustan el contenido interior.
- La impresora redistribuye los medios y los datos en pantallas amplias, y se adapta a móvil sin reducir la legibilidad. Las opciones de cámara e ilustración permanecen independientes.
- Revisión de luces, clima, consumos, interruptores, cámaras, plano e Inicio: cuadrículas adaptables y filas completas; se evitan huecos y desbordamientos con nombres largos.
- 275 comprobaciones responsive y 36 de impresora en navegador, con datos y servicios simulados.

## 0.37.6-preview — tamaños de impresora (28 de diciembre de 2026)

- Corrige la anchura de la tarjeta de impresora: en pantallas amplias la selección Pequeña, Media, Grande y Completa se respeta aunque sea la única tarjeta de la sección. En móvil la tarjeta ocupa todo el ancho para mantener la legibilidad. El resto de módulos mantiene el ajuste flexible.
- Selectores independientes de tamaño de la ilustración/GIF y cámaras: 100 %, 85 %, 70 % y 55 %. Conservan proporción, calidad original y el ancho de los sensores; disponibles en el editor de tarjeta independiente e integrada. Las configuraciones existentes conservan el tamaño de los medios al 100 %.
- El editor de impresora refleja correctamente los valores predeterminados del vídeo y del mando opcional.
- 161 pruebas lógicas, 27 comprobaciones de impresora (incluidas mediciones visuales de los tamaños y controles simulados) y 90 comprobaciones adaptables, sin conectar con dispositivos reales.

## 0.37.5-preview — impresora 3D (28 de diciembre de 2026)

- Simulación visual CoreXY del cabezal y la pieza por capas, vinculada al progreso real; pausa y preferencias de movimiento respetadas. No representa coordenadas ni geometría reales.
- Imagen completa sin recortes, proporción constante 1400:788 y progreso/tiempos separados de la imagen. Admite GIF personalizado solo mientras imprime.
- Mando de alimentación opcional para una entidad switch: encender/apagar con confirmación, aviso al interrumpir una impresión, y bloqueo de mandos respetado. No se habilita automáticamente en configuraciones existentes.
- Cámaras con reproductor nativo de HA en modo directo por defecto y alternativa de imagen actualizada, cuando el proveedor no admite directo. Sin recrear los reproductores al actualizar sensores.
- 160 comprobaciones lógicas y 21 comprobaciones de navegador con cámaras simuladas. El vídeo real queda pendiente de prueba.

## 0.37.4-preview — anchura adaptable (27 de diciembre de 2026)

- Panel principal sin límite fijo de anchura; las filas incompletas crecen hasta ocupar el espacio disponible, respetando la proporción preferida mientras cabe.
- Cámaras, clima, consumos, plano 3D e impresora adaptados al ancho del contenedor. Etiquetas de luz compactas con temperatura en una línea separada.
- 158 pruebas lógicas, 90 comprobaciones adaptables a cinco anchuras y 12 comprobaciones de iluminación, sin servicios de HA.
- Donaciones voluntarias en README y botón Sponsor de GitHub, manteniendo GPL v3. Candidato local pendiente de publicación.

## 0.37.3-preview — luces compactas (desarrollo local)

- Una sección dedicada a luces usa todo el ancho y la selección de tamaño cambia la densidad de miniaturas.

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
