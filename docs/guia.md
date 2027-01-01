# Mirador Dashboard — 0.37.10-preview (edición genérica)

Colección de tarjetas visuales para Home Assistant: 13 módulos y una tarjeta principal que los organiza. Es un recurso de frontend (tarjetas Lovelace), no una integración Python. No necesita escribir YAML para configurar las tarjetas.

**Versión preliminar publicada.** Disponible como repositorio personalizado en Marketplace. Probada la actualización a 0.37.10-preview en Home Assistant OS 2026.12.4. Todavía no figura en el catálogo general. No cargues dos versiones estándar a la vez: registran los mismos nombres de tarjetas.

## Instalación recomendada desde Marketplace

1. Como administrador, abre Ajustes → Marketplace → Añadir desde enlace. Si se solicita, conecta tu cuenta de GitHub a Marketplace desde Home Assistant.
2. Introduce `shaulo/mirador-dashboard` y elige Panel de control (plugin) si te pide la categoría. Abre el repositorio.
3. En el menú del repositorio activa Incluir versiones preliminares. Selecciona la release publicada `v0.37.10-preview`, no un identificador de commit.
4. Instala y recarga el navegador. No añadas un segundo recurso manual si Marketplace ya lo registró.
5. En un panel nuevo, crea una vista de tipo Panel para que la tarjeta principal aproveche todo el ancho. Añade Mirador · Tarjeta principal, abre el asistente, elige dispositivos, revisa las propuestas y guarda.
6. Comprueba los estados y las referencias. Deja los mandos bloqueados durante las pruebas y habilítalos únicamente tras verificar la configuración y las protecciones físicas.

La tarjeta también puede añadirse individualmente en cualquier vista compatible. Consulta [migración y actualización segura](migracion.md) antes de importar copias o actualizar.

## Instalación manual alternativa en una instancia de pruebas
1. Copia `dist/mirador-dashboard.js` a `/config/www/mirador-dashboard/mirador-dashboard.js`. Las ilustraciones están incluidas en el recurso.
2. En Ajustes → Paneles de control → Recursos, añade `/local/mirador-dashboard/mirador-dashboard.js?v=0.37.10-preview` como módulo JavaScript (activa modo avanzado si es necesario).
3. Si acabas de crear `www`, reinicia Home Assistant para servir los recursos locales. Recarga el navegador, edita un panel nuevo y añade **Mirador · Tarjeta principal** o cualquiera de las tarjetas individuales.
4. Abre el editor y pulsa **Asistente de configuración**. Selecciona únicamente los dispositivos y sensores que quieras mostrar. Revisa las secciones y confirma; guarda la tarjeta desde Home Assistant.
5. Comprueba los estados, unidades y dirección de flujos antes de confiar en las lecturas. El recurso no controla el flujo eléctrico ni sustituye las protecciones físicas.

Si ya usas otra edición, no la sobrescribas para probar esta. Usa una instancia separada o la demo HTML sin conexión. La edición genérica admite escenas de referencia con geometría portable y rechaza las copias antiguas sin esa geometría.

## Configuración sin YAML

| Tarjeta | Opciones |
| --- | --- |
| Principal | Presentación integrada o independiente, secciones, orden, tamaños, duplicado, cabeceras fijadas, preferencia de animaciones, asistente y copia/restauración. |
| Energía | Solar, microinversores individuales, batería, SOC, inversor, red, casa, generador y acumulados diarios. Todo opcional. Signos y unidades configurables. |
| Fachada | Fotos día/noche, sol, meteorología, contactos, contornos de apertura, mandos de impulso y decoración LED sobre la imagen. |
| Luces | Ilustración propia o de catálogo, color RGB real cuando se proporciona, brillo y menú de detalles. |
| Clima | Temperatura por estancia, media si se selecciona, acciones de calefacción y aire preconfiguradas. |
| Consumos | W actuales, kWh del día, total y mando individual opcional. Grupos e ilustraciones cuadradas con esquinas redondeadas, potencia visible y borde activo. |
| Cámaras | Tamaños y modo automático / vídeo en directo configurables y Birdseye opcional (requiere Frigate/Advanced Camera Card según configuración). |
| Frigate | Último evento e imagen cuando se seleccionan las entidades correspondientes. |
| Depósito | Litros, porcentaje y umbrales de aviso configurables. |
| En marcha | Equipos seleccionados expresamente, por estado activo o umbral de potencia; W actuales si existe sensor de potencia. |
| Luces encendidas | Solo luces activas, acción de apagado. |
| Interruptores | Selección individual, imagen y estado. |
| Plano 3D | Plantas, habitaciones, muros, muebles, dispositivos, imagen guía y editor visual. |
| Impresora 3D | Estado, progreso, hora prevista/restante, temperaturas, cabezales configurables, imagen personalizada y animación ilustrativa del cabezal y de la pieza. Las cámaras usan modo directo nativo por defecto (requiere que el proveedor admita vídeo); se puede seleccionar Automática. |

El asistente comienza sin entidades seleccionadas, ofrece búsqueda y sugerencias conservadoras. No asigna automáticamente mandos de puertas ni interruptores. Las operaciones de edición son borradores y solo se aplican si se guarda la tarjeta. No crea automatizaciones.

### Asistente ampliado
En Dispositivos selecciona explícitamente las entidades. En Energía se configuran los flujos y acumulados; dentro de Microinversores, signos, acumulados e imágenes individuales. En Detalles, despliega los grupos y cada dispositivo para personalizar nombres, ilustraciones (con vista previa), imágenes propias, grupos y temperaturas. También puedes elegir sensores para la media de clima, climatización adicional mediante una entidad de estado, temporizadores y scripts/botones de uso seguro, contadores y mandos de consumo, una primera planta con medidas y foto de referencia, y datos y cabezales de la impresora. Todo es opcional; el asistente no infiere acciones peligrosas.

En Revisar, despliega cada tarjeta para ver sus entidades exactas. No se puede añadir un borrador vacío, un sensor de potencia duplicado en flujos, umbrales incoherentes, una fachada sin imagen o medidas de planta fuera de rango. Las secciones existentes no se reemplazan. Los mandos requieren selección explícita; la creación del borrador no invoca servicios. Guarda después en el editor de Home Assistant.

Prueba reproducible sin conexión: `python3 tests/build_wizard_test.py` y abre `tests/wizard-browser.html`. Comprueba 13 escenarios sobre el asistente real, incluida la revisión de referencias, asociaciones y ausencia de llamadas a servicios.

### Fachada y Navidad
Sube imágenes propias de día y noche, con el mismo encuadre. Selecciona entidades de estado y coloca los marcadores. Para puertas configura el mando explícitamente; la confirmación no sustituye las protecciones físicas.

En «Decoraciones sobre tu fachada», selecciona Guirnalda o Matriz LED, una entidad light/switch y el color. Dibuja el recorrido o dos esquinas opuestas. La matriz admite de 2 a 32 filas y columnas, 14 × 14 por defecto. Las fechas predeterminadas son 5 de diciembre a 9 de enero y solo se muestra si está encendida; pueden cambiarse o desactivarse. Es una representación animada, no una copia de píxeles de WLED.

### Plano 3D
Crea una planta, fija medidas y opcionalmente selecciona la imagen de referencia. Añade habitaciones, muros, muebles y dispositivos pulsando sobre la cuadrícula. Arrastra en modo Seleccionar, ajusta propiedades y alterna la vista 3D previa. Para otras plantas usa + Planta. La demo incluye una maqueta ficticia; nunca se incluye un plano de una vivienda real.

### Energía
Los equipos que no están configurados no aparecen. Si un equipo está configurado y su sensor lee 0 W, aparece sin producción; una lectura no disponible no se convierte en cero. Comprueba el signo de red y batería, y si la producción principal ya incorpora los microinversores, para evitar dobles conteos. Los acumulados deben proceder de sensores diarios del sistema. El generador y los microinversores son fuentes CA independientes; no se presupone que exista un inversor híbrido ni batería.

## Desarrollo
- `src/`: código fuente genérico.
- `dist/`: recurso único y archivos de ilustración para reconstrucción.
- `tests/`: pruebas con Node.js (`node tests/energy.test.mjs`).
- `examples/`: ejemplos ficticios opcionales para usuarios avanzados; no son necesarios para configurar mediante la interfaz.
- `demo.html`: demostración con datos simulados sin conexión.
- `python3 build.py`: reconstruye el recurso desde sus fuentes e ilustraciones.

## Estado de validación
158 pruebas lógicas superadas con JavaScriptCore, incluidas las de energía opcional, planos, decoraciones y rechazo de formatos de plano privados. La instalación manual genérica anterior se validó en una instancia HAOS independiente. La corrección de scroll también fue confirmada por el usuario en iPhone con la edición privada 0.25.1. Falta validar todas las integraciones reales y el proceso de distribución comunitaria. No publicada.

Comprobación visual realizada en Chrome local: maqueta ficticia con dos plantas, editor de plano, impresora genérica con progreso, hora prevista y datos simulados, y los cinco pasos del asistente. Al revisarlo sin seleccionar entidades, no genera tarjetas y el botón Añadir al borrador está deshabilitado. Las cámaras de la demo no tienen señal por diseño.

### Prueba de estabilidad en móvil
Ejecuta `python3 tests/build_scroll_test.py` y abre `tests/scroll-browser.html` en un navegador. Simula 24 actualizaciones de estado con un contenedor de 390 × 660 px y verifica la identidad de la tarjeta y sus botones, la carga de fachada, el RGB, los eventos de pulsación corta/larga y la posición de desplazamiento. No conecta a Home Assistant ni ejecuta servicios reales. El ensayo no sustituye una prueba en iOS/Android físicos.

## Tamaños de impresora 3D

Abre el editor de la tarjeta independiente, o el editor de Mirador → Secciones → Impresora 3D → selecciona la tarjeta. Configura **Tamaño de la ilustración y animación** y **Tamaño de las cámaras** por separado: Completo (100 %), Grande (85 %), Mediano (70 %) o Pequeño (55 %). Las imágenes mantienen sus proporciones; se reduce el tamaño de visualización, no la resolución de los archivos ni el tamaño de las temperaturas. En móvil se adapta la distribución.

En la tarjeta principal, cuando la impresora es la única tarjeta de su sección, **Tamaño de impresora** cambia la densidad interna sin reducir el ancho exterior. En pantallas amplias los datos quedan directamente debajo de la ilustración y las cámaras a su derecha. **Tamaño de los datos (respecto a la ilustración)** permite escoger 100 %, 85 %, 70 % o 55 %; por defecto tienen la misma anchura que la imagen. Se respeta una anchura mínima cuando hay espacio para mantener la lectura. En móvil se redistribuyen en filas. Los tamaños de los medios pueden seguir ajustándose independientemente. Las configuraciones existentes conservan los tamaños de medios seleccionados.

## Distribución adaptable de las secciones

Cuando una sección contiene una sola tarjeta, esta aprovecha todo el ancho disponible. Los tamaños de luces, clima, consumos e interruptores regulan la densidad de sus elementos; el tamaño de cámaras regula sus columnas y el plano regula su altura en pantallas amplias. Si hay varias tarjetas, **Anchura** sigue organizando sus proporciones, rellenando las filas. Los tamaños se adaptan automáticamente a pantallas estrechas para evitar desplazamiento horizontal y mantener la legibilidad.

## Alimentación de impresora 3D

En el editor de la tarjeta, elige el enchufe en **Enchufe / alimentación** y activa **Permitir encender/apagar con confirmación**. Solo se permite una entidad switch con estado conocido; cada orden requiere confirmación. Al apagar una impresión activa se avisa de que se interrumpe el trabajo y la refrigeración. Las configuraciones existentes siguen en solo lectura hasta activar esta opción. La imagen fija, opcional de apagado y GIF personalizado se muestran en un marco de proporción 1400:788, sin recortes.

## Animaciones y accesibilidad

En la tarjeta principal, **Animaciones** permite Automático (predeterminado: respeta la preferencia del dispositivo), Activadas o Desactivadas. Energía, depósito, fachada, plano e impresora pueden heredar el ajuste o escoger uno propio. Desactivar movimiento conserva las flechas de sentido y los valores en pantalla. Si solo Windows tiene las animaciones quietas, comprueba Configuración → Accesibilidad → Efectos visuales → Efectos de animación. No es necesario alterar el sistema si eliges conscientemente Activadas en Mirador. Los reproductores de cámara externos conservan sus propios ajustes.

## Edición del plano

Selecciona una planta y utiliza los botones para añadir habitaciones, muros, muebles o marcadores. Las habitaciones y los muros se dibujan mediante dos puntos; los muebles y dispositivos se colocan mediante un punto. Ajusta la cuadrícula, la opacidad de la imagen guía y las propiedades del objeto. Deshacer/Rehacer conserva hasta 40 cambios de configuración en la sesión de edición; no cambia ninguna entidad real. Abre Vista 3D para girar o ver desde arriba y pulsa Usar este ángulo para guardar la perspectiva inicial. Guarda finalmente la tarjeta desde Home Assistant.

## Copia, migración y restauración sin YAML

En la configuración de **Mirador · Tarjeta principal**, abre **Copia y restauración**. Descarga el archivo JSON de tu borrador y guárdalo de forma privada: contiene los nombres de secciones, referencias de entidades, opciones y rutas de imágenes. No incluye credenciales por diseño ni copia automáticamente imágenes, servicios, dispositivos, automatizaciones, bases de datos o configuraciones de otros paneles. No es una copia completa de Home Assistant.

Para recuperar una tarjeta o trasladarla a otra instancia, crea primero una tarjeta principal de Mirador. Selecciona tu archivo JSON y revisa el resumen de las tarjetas, entidades no encontradas y referencias de imagen. Para referencias de lectura que ya no existen, puedes elegir explícitamente una entidad del mismo dominio (sensor, cámara, etc.) en el sistema de destino. Los mandos de puertas, luces, interruptores y scripts no se reasignan desde este selector: deben comprobarse en su propia tarjeta. Pulsa **Sustituir borrador**, revisa el resultado y pulsa Guardar en Home Assistant. Cancelar antes de aplicar conserva el original.

Para llevarte las imágenes, abre **Descargar imágenes propias** en el origen y guarda cada archivo numerado junto al JSON. Las descargas son individuales, solo desde la misma instancia, en formatos JPEG, PNG, WebP, GIF o AVIF de hasta 12 MB. Si una descarga no está disponible, utiliza el original o la copia de Home Assistant. En destino, abre **Reasignar imágenes**, despliega la referencia y elige o sube una imagen desde el selector nativo. Una selección sustituye todas las apariciones de esa referencia, sin reescribir los archivos originales. Las imágenes se suben a Home Assistant al elegirlas, incluso si luego cancelas el borrador. El JSON no contiene las imágenes; no se suben ni descargan automáticamente. El importador admite solo el formato de copia Mirador esquema 1, con un máximo de 2 MB; no convierte YAML ni tarjetas externas. Los planos de referencia contienen su geometría portable en el JSON; la imagen se traslada por separado.

## Actualización reversible, instalación limpia y retirada

- **Primero:** guarda una copia completa de Home Assistant y, a partir de 0.29.0-preview, una copia JSON de cada tarjeta principal de Mirador. Comprueba también dónde están tus imágenes.
- Descomprime la versión nueva en una carpeta local independiente. `python3 verify_release.py` (opcional, ejecutado localmente) verifica tamaños y SHA-256 de los archivos del paquete, no escribe ni conecta a Home Assistant. Comprueba que no hay errores.
- Copia exclusivamente `dist/mirador-dashboard.js` al directorio dedicado de `www`, con nombre nuevo por versión, p. ej. `mirador-dashboard-v0.37.10-preview.js`. En Recursos sustituye la URL antigua por `/local/mirador-dashboard/mirador-dashboard-v0.37.10-preview.js?v=0.37.10-preview` como módulo JavaScript. **No añadas un segundo recurso Mirador**: los nombres de los elementos se registran una sola vez. Conserva el recurso anterior. Recarga el navegador.
- La configuración Lovelace se conserva en Home Assistant al cambiar un recurso. Verifica las tarjetas y sus estados (sin accionar mandos físicos), imágenes, tamaños, acciones, modo móvil y ausencia de errores. Si algo falla, vuelve a la URL anterior y recarga; si guardaste un nuevo formato de configuración incompatible, recupera tu copia anterior.
- Para retirar Mirador, guarda antes tus copias y quita las tarjetas de Mirador desde sus paneles. No borres entidades, automatizaciones ni imágenes compartidas. Quita el recurso de Mirador solo cuando no queden tarjetas que lo utilicen, y recarga. Conserva los archivos para una instalación posterior si lo deseas.
- La instalación, actualización reversible y retirada manual se comprobaron en HAOS. La actualización y reinstalación mediante Marketplace (repositorio personalizado) también se han comprobado con 0.37.10-preview, conservando la configuración y el bloqueo de mandos; no hace falta cambiar credenciales.

## Cámaras y Frigate

En cada tarjeta de cámaras o en Detalles → Cámaras del asistente, elige **Automática · imagen actualizada** (predeterminada) o **En directo · vídeo continuo**. La opción se aplica a las cámaras nativas de la tarjeta y no cambia la configuración de Frigate, MQTT o las cámaras. El vídeo continuo puede consumir más ancho de banda y recursos; depende de la compatibilidad de Home Assistant, la red y el navegador. Para Birdseye, activa su restream en Frigate, habilita la entidad de cámara que expone la integración, selecciónala como cualquier otra cámara y elige En directo. No requiere Advanced Camera Card. Las configuraciones antiguas que lo usaban mantienen compatibilidad; el selector antiguo solo aparece si estaba activado. En Último evento de Frigate, el selector muestra solo cámaras detectadas por el identificador de instancia de Frigate; una referencia anterior que no se detecta permanece visible para revisarla.


### Si Birdseye no inicia el vídeo

1. Comprueba primero la misma entidad en **Medios → Camera** o en el diálogo nativo de la cámara de Home Assistant. Si tampoco reproduce, revisa el flujo en Frigate antes de atribuir el fallo a Mirador. Si la cámara sí funciona de forma nativa, revisa el modo En directo y prueba Reconectar en Mirador.
2. En Frigate comprueba que Birdseye está habilitado y que su retransmisión RTSP está activa. El modo Movimiento u Objetos es compatible con Mirador: no es necesario elegir Continuo.
3. Si tarda en conectar tras periodos sin movimiento, Frigate recomienda un latido en reposo reducido (por ejemplo, `birdseye.idle_heartbeat_fps: 1` o `2`), que reenvía el último fotograma compuesto sin cambiar qué cámaras entran en Birdseye. Algunas versiones requieren reiniciar Frigate; planifica la interrupción de detección y grabación y conserva una copia antes. No cambies esta opción automáticamente.
4. Comprueba que Home Assistant puede acceder al restream RTSP de Birdseye y que el vídeo vuelve al detectar actividad. No expongas RTSP a Internet ni compartas URL con credenciales en incidencias.

Referencias: [Birdseye de Frigate](https://docs.frigate.video/configuration/birdseye/) y [Retransmisión RTSP](https://docs.frigate.video/configuration/restream/).


## Mejoras del editor de plano y reconexión (0.32.0)
- Medir: toca dos puntos del plano para consultar la distancia en metros según las dimensiones configuradas y el ajuste a cuadrícula. La regla es temporal y no modifica la tarjeta.
- Duplicar planta (sin mandos): copia habitaciones, muros, muebles, imagen guía y posición de los marcadores. Las referencias de entidades quedan vacías en la nueva planta, para que se asignen expresamente. Deshacer recupera la estructura anterior.
- Los marcadores de la maqueta conservan su botón al cambiar el estado o la proyección, para no interrumpir una pulsación.
- Reconectar cámaras: reinicia los reproductores de esta tarjeta sin recargar la página ni accionar equipos. Cuando se detecta una transición de conexión de HA o de disponibilidad de una cámara, Mirador vuelve a preparar los reproductores afectados. Si falla la creación del reproductor, se reintenta con espera creciente (2–30 segundos), sin duplicar intentos. Al salir de la tarjeta se cancela el temporizador. No inspecciona el vídeo ni garantiza detectar un reproductor congelado si HA sigue indicando disponibilidad; en ese caso se puede usar Reconectar. No cambia la configuración de Frigate ni los modos de cámara. Las pruebas de esta versión usan estados y reproductores simulados; falta comprobar una interrupción real en HAOS.

## Modo de revisión de copias importadas (0.33.0)

Al aplicar cualquier copia JSON, Mirador activa **Bloquear mandos (modo de revisión)** en la tarjeta Principal. Se mantienen los identificadores, las imágenes y el diseño, y se muestran los estados disponibles. No se envían órdenes de puertas, luces, interruptores ni scripts desde los controles bloqueados; tampoco se abre Más información desde ellos. El vídeo de cámaras nativas y las imágenes de eventos pueden seguir mostrándose; la tarjeta externa Advanced Camera Card no se inicia en revisión.

Tras verificar cada referencia en la instancia de destino, entra en el editor de Principal, desmarca el bloqueo, confirma y guarda desde HA. Puedes volver a bloquear en cualquier momento. Las tarjetas existentes que no se importen mantienen su comportamiento. Es una protección de interfaz de Mirador contra uso accidental, no un permiso de seguridad de Home Assistant ni una protección física de puertas. Las demás interfaces del sistema conservan sus propios permisos.

Las rutas de imagen con retrocesos de directorio o separadores codificados se rechazan; utiliza una imagen seleccionada mediante el navegador de medios o una ruta local directa. Las copias pueden contener datos privados y nunca deben publicarse.

Pruebas: `python3 tests/build_backup_test.py` genera el ensayo de migración y bloqueo con dos conjuntos de entidades simuladas. El ensayo no conecta a HA. Se comprobó la migración de un JSON de origen ficticio, con reasignación, guardado y descarga de imagen reales en HAOS. La migración de una vivienda completa entre dos instalaciones físicas independientes sigue pendiente.

## En marcha (0.34.0)
Desde el editor de la tarjeta se conserva la entidad activa anterior y se puede asociar un sensor de potencia (W, kW o MW). El umbral en W es opcional: si se configura, sustituye la condición por estado. Sin umbral se respeta el estado activo explícito o el reconocimiento automático. Solo se muestra una actividad con datos válidos. Cada fila compacta muestra nombre, potencia disponible y tiempo aproximado desde el último cambio de estado; si el criterio es potencia o la acción climática es un atributo, no se inventa una hora de inicio: se puede seleccionar un sensor de fecha/hora ISO de inicio. El total suma lecturas de potencia conocidas sin duplicar sensores y se etiqueta como potencia medida si no cubre todas las filas. El estado se conserva en la información accesible de la fila. Los equipos apagados no aparecen. Luces encendidas no cambia.

### Corrección 0.34.1
Preserva la identidad de las regiones de aviso al actualizar la tarjeta, evitando que el mensaje de lista vacía quede como aviso obsoleto al pasar a activa.

### Plano de referencia portable (0.35)
Admite escenas con imagen, límites de plantas, muros, geometría de mobiliario, zonas de luz y marcadores, sin incluir ninguna casa concreta en el recurso genérico. Mantiene giro, modo 2D y control de dispositivos, con bloqueo de mandos durante revisión. El editor permite cambiar la imagen y revisar las entidades del mismo dominio; la geometría importada se conserva, no se redibuja con el editor de plantas genérico. Las versiones antiguas sin datos de escena requieren una conversión específica desde su recurso original.

### Controles de garaje y filas compactas (0.35.3)
Para un garaje con pulsador único, el modo `garage_pulse` presenta siempre una confirmación explícita: abrir, parar o cerrar según el controlador físico. Una confirmación envía un único pulso; no existe una espera artificial entre pulsos. Mientras haya una solicitud pendiente o el relé esté activo, Confirmar se deshabilita temporalmente y no se encolan órdenes. Si el contacto no está disponible, se bloquea el mando. Cancelar nunca envía órdenes. Las puertas de solo apertura conservan su propio modo. La confirmación no sustituye los dispositivos físicos de seguridad.
Ejecuta `python3 tests/build_garage_test.py` y abre `tests/garage-browser.html` para comprobar 15 casos simulados sin conectar a Home Assistant. La tarjeta En marcha usa una fila compacta por equipo, con W cuando hay sensor y tiempo conocido cuando procede.

### Climatología avanzada (0.35.5)
La fachada muestra las partículas de lluvia y granizo, copos de nieve, capas suaves de nubes y niebla, ráfagas con hojas, luminosidad solar y estrellas discretas según el estado de la entidad meteorológica y el periodo del sol. La lluvia de día refuerza el contraste. Las animaciones se suspenden fuera de pantalla o en una pestaña oculta y respetan la preferencia del dispositivo o de Mirador. No hay órdenes a dispositivos ni tráfico de red para estas partículas. No se inventa precipitación si la entidad no indica precipitación. El recurso genérico no contiene el dibujo particular de ninguna vivienda; las decoraciones se configuran mediante el editor visual.
Ejecuta `python3 tests/build_weather_test.py` y abre `tests/weather-browser.html` para comprobar los modos, el ciclo de animación y su parada.

### Fachadas portables (0.36.0)
La copia JSON conserva las guirnaldas, matrices LED y dibujos importados de bombillas (hasta 600 por dibujo), además del contorno del cielo opcional (3–32 vértices). El editor permite mover un dibujo importado como conjunto, deshacer su desplazamiento y configurar su entidad y temporada. También permite dibujar, corregir y guardar el contorno sobre la foto. Las imágenes se migran aparte; no se incluyen fotos o dibujos particulares en el recurso genérico. Configuraciones antiguas que solo tengan referencias navideñas específicas necesitan convertir el trazado a decoraciones portables. Una restauración queda con mandos bloqueados hasta su revisión. Ejecuta `python3 tests/build_facade_portable_test.py` y abre el HTML generado para verificarlo sin dispositivos reales.

### Reconexión discreta de cámaras (0.36.1)
La barra de reconexión no ocupa espacio mientras la cámara funciona. Ante errores de carga, se reintenta automáticamente con espera creciente; el botón aparece tras dos fallos. El modo vídeo comprueba avance o errores de elementos de vídeo accesibles y visibles; un estancamiento de 15 segundos permite recuperar solo el reproductor afectado. Tras dos recuperaciones fallidas ofrece el botón manual. No se diagnostica un flujo encerrado en un componente inaccesible ni se reinician vídeos pausados deliberadamente. Si el navegador o HA pierde conexión, espera al restablecimiento. Las actualizaciones de sensores no recrean reproductores sanos. No invoca servicios de cámaras.

### Asistente de instalación y migración simplificado (0.37.0)
La restauración presenta un resumen por sección y separa entidades encontradas, no encontradas y encontradas sin datos. Las referencias de lectura se revisan de forma opcional, con búsqueda, filtro por dominio y páginas de 15 referencias. No hay un límite artificial de 100 referencias: las decisiones se conservan al cambiar de página o filtro. Solo se ofrecen entidades del mismo dominio (y de Frigate cuando corresponde); debe verificarse que representan la misma medida. Los mandos nunca se reasignan automáticamente y la copia restaurada permanece bloqueada. Las imágenes se reasignan explícitamente. El botón de sustituir el borrador está antes de los detalles.
Si existe una entidad Birdseye nativa, el asistente permite seleccionarla expresamente para Inicio en directo, sin modificar la cuadrícula. Una copia con una cámara principal antigua de un solo elemento puede adaptarse expresamente a la entidad nativa; no se modifican cuadrículas. La selección rápida de luces y temperaturas sugeridas es opcional, revisable, y no ejecuta servicios físicos.

### Recuperación del vídeo nativo (0.37.1)
Si el reproductor nativo de HA esconde su elemento de vídeo al fallar, Mirador detecta un error multimedia explícito en un vídeo accesible dentro de una cámara nativa en directo. Se conserva el límite de dos recuperaciones, y un vídeo visible sano o pausado no se reinicia por un error oculto antiguo. No se interpreta el texto del aviso ni se cambia el modo directo automáticamente. Una tarjeta nativa de HA también reprodujo el error en la VM; la causa del fallo del flujo no está determinada. El cambio no soluciona fallos de servidor y no puede inspeccionar elementos inaccesibles.
