# Mirador Dashboard

**Tu casa, a primera vista.**

Proyecto de **Shaulo**.

[![Donar con PayPal](https://img.shields.io/badge/PayPal-Apoyar%20Mirador-003087?logo=paypal&logoColor=white)](https://paypal.me/Shaulo)

Si Mirador te resulta útil, puedes apoyar voluntariamente su desarrollo con una donación. Mirador seguirá siendo gratuito y de código abierto (GPL v3).

Mirador reúne los dispositivos de Home Assistant en tarjetas visuales, con ilustraciones, animaciones, un plano interactivo y un asistente de configuración. Úsalo como un panel integrado o elige las tarjetas que necesites.

> **0.37.7-preview** · Distribución adaptable en todas las secciones: reducir el tamaño del contenido ya no estrecha una sección con una sola tarjeta. Impresora con imágenes, cámaras y datos redistribuidos; luces, clima, consumos, interruptores, cámaras y plano aprovechan la anchura disponible. Conserva los controles con confirmación. Validada con datos simulados.

![Mirador: ejemplo de inicio integrado con energía, luces y equipos activos](docs/capturas/inicio.png)

*Captura del propio componente en modo demostración. Las entidades, valores y viviendas del ejemplo son ficticios.*

## Qué puedes hacer

- **Energía:** visualiza solar, batería, red, consumo, microinversores y generador si están configurados.
- **Tu vivienda:** plano 3D editable, plantas, habitaciones, muebles, sensores y controles asociados.
- **Fachada:** utiliza tus propias imágenes de día y noche, estados de puertas, efectos meteorológicos y decoración LED.
- **Dispositivos:** luces RGB, clima, consumo diario, equipos en marcha, interruptores y depósito.
- **Cámaras:** vídeo en directo o imagen actualizada, Birdseye y último evento de Frigate cuando están disponibles.
- **Impresión 3D:** progreso, tiempo, temperaturas, cabezales y cámaras configurables.

### Tu fachada cambia con el tiempo

![Fachada de día y noche con sol, lluvia, viento, niebla, nieve y tormenta nocturna](docs/capturas/fachada-climatologia.gif)

*Demostración animada del motor meteorológico real de Mirador sobre imágenes de la fachada de Shaulo, con condiciones simuladas; sin datos de sensores ni cámaras reales. Las imágenes de su vivienda se muestran exclusivamente a modo de ejemplo, no forman parte del recurso instalable.*

![Ejemplo de plano 3D, luces y consumos](docs/capturas/modulos.png)

## Configura sin editar YAML

Añade la tarjeta principal, abre el asistente y selecciona tus entidades. Revisa las secciones propuestas y guarda el panel desde Home Assistant. También puedes utilizar las tarjetas individuales, reorganizar tamaños y posiciones o exportar tu configuración. Las tarjetas llenan el ancho disponible y se redistribuyen según el espacio; si una sección solo tiene Luces, el tamaño elegido ajusta sus miniaturas. Para aprovechar toda la pantalla, utiliza una vista Panel con una sola tarjeta principal de Mirador.

![Asistente de configuración visual en cinco pasos con entidades ficticias](docs/capturas/asistente.png)

No se asignan mandos peligrosos automáticamente. Al importar una copia se activa el modo de revisión y las acciones quedan bloqueadas hasta que las revises y decidas habilitarlas. Es una protección de interfaz, no un permiso de seguridad de HA ni una protección física.

<!-- ha-marketplace:exclude-start -->
## Instalación desde Marketplace

[![Abrir Mirador Dashboard en Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=shaulo&repository=mirador-dashboard&category=plugin)

Añade el repositorio como repositorio personalizado. En el menú de Mirador, activa **Incluir versiones preliminares** si deseas instalar una preview. Todavía no figura en el catálogo público de Marketplace.

## Instalación manual de pruebas

**Antes:** guarda una copia de Home Assistant. Si ya tienes Mirador, exporta la configuración y conserva el recurso anterior; no cargues dos versiones a la vez.

1. Copia `dist/mirador-dashboard.js` a `/config/www/mirador-dashboard/mirador-dashboard.js`.
2. En Ajustes → Paneles de control → Recursos, registra `/local/mirador-dashboard/mirador-dashboard.js?v=0.37.7-preview` como módulo JavaScript (activa modo avanzado si fuera necesario).
3. Recarga el navegador y añade **Mirador · Tarjeta principal** a un panel nuevo.
4. Abre el asistente y selecciona las entidades. Comprueba los estados, unidades, cámaras y controles antes de habilitarlos.

Las ilustraciones de catálogo están incorporadas al JS. Las fotografías de la vivienda y la señal de cámara se configuran con tus propios recursos. Mirador no instala Frigate, MQTT ni crea automatizaciones por ti.

<!-- ha-marketplace:exclude-end -->

## Documentación y demostración

- [Guía completa de tarjetas y configuración](docs/guia.md)
- [Actualización, migración y retirada](docs/migracion.md)
- [Cambios y alcance de validación](CHANGELOG.md)
- [Seguridad y privacidad](SECURITY.md)
- [Ejemplos YAML opcionales](examples/)
- `demo.html`: abre localmente en un navegador para explorar las tarjetas y sus editores con datos ficticios.

## Desarrollo

```sh
python3 verify_release.py
python3 build.py
python3 verify_release.py
node tests/energy.test.mjs
python3 tests/build_cameras_test.py
python3 tests/build_responsive_test.py
```

Abre `tests/cameras-browser.html` en un navegador para la prueba de cámaras sin conexión. El JS incluido ha superado 160 comprobaciones lógicas en JavaScriptCore y 21 comprobaciones de impresora en Chrome con datos simulados. Las pruebas de distribución y luces anteriores se realizaron en 0.37.4. Ejecuta `python3 tests/build_printer_test.py` y abre el HTML generado para comprobar ambas modalidades de tarjeta. La versión anterior superó 58 comprobaciones de cámaras y eventos; incluye validación real de instalación manual, Birdseye y actualización de eventos con Frigate. No se ha certificado compatibilidad con otras versiones de HAOS ni estabilidad durante horas. El validador automático de Marketplace superó las comprobaciones en la versión anterior; también se verificó la instalación, retirada y reinstalación desde Marketplace. Queda por probar la actualización de esta nueva versión.

## English summary

Mirador Dashboard is a collection of visual Lovelace cards for Home Assistant: energy, a configurable 3D floor plan, lights, climate, power consumption, cameras/Frigate, a fuel tank and 3D printing. The visual setup wizard is currently in Spanish. This is a preview candidate, not yet listed in the Marketplace catalog.

## Licencia

El titular ha elegido **GNU General Public License, versión 3 (GPL-3.0-only)** para el código original de Mirador. Consulta el [texto de la licencia](LICENSE) y el [alcance y avisos](NOTICE.md).

Las ocho ilustraciones de catálogo y las animaciones fueron generadas con ChatGPT para Mirador. Shaulo ha elegido GPL-3.0-only para el código y las ilustraciones genéricas, en la medida en que dispone de derechos para concederla. Las fotografías, configuraciones y señales de cámara de los usuarios quedan excluidas de la licencia de Mirador. El GIF de fachada es una excepción de presentación, con derechos separados (ver NOTICE.md). Esta versión no está aprobada para el catálogo de Marketplace; queda pendiente de candidatura al catálogo y prueba de actualización.
