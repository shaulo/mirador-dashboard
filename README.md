# Mirador Dashboard

**Tu casa, a primera vista.**

Proyecto de **Shaulo**.

[![Donar con PayPal](https://img.shields.io/badge/PayPal-Apoyar%20Mirador-003087?logo=paypal&logoColor=white)](https://paypal.me/Shaulo)

Si Mirador te resulta útil, puedes apoyar voluntariamente su desarrollo con una donación. Mirador seguirá siendo gratuito y de código abierto (GPL v3).

Mirador reúne los dispositivos de Home Assistant en tarjetas visuales, con ilustraciones, animaciones, un plano interactivo y un asistente de configuración. Úsalo como un panel integrado o elige las tarjetas que necesites.

> **1.0.0** · Primera edición estable propuesta, basada en la última versión preliminar 0.37.10-preview. Conserva todos los módulos, el asistente visual y las opciones de migración.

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

Añade el repositorio como repositorio personalizado. Selecciona la release publicada correspondiente; solo activa **Incluir versiones preliminares** si deseas probar una preview. Mirador todavía no figura en el catálogo público de Marketplace.

## Instalación manual de pruebas

**Antes:** guarda una copia de Home Assistant. Si ya tienes Mirador, exporta la configuración y conserva el recurso anterior; no cargues dos versiones a la vez.

1. Copia `dist/mirador-dashboard.js` a `/config/www/mirador-dashboard/mirador-dashboard.js`.
2. En Ajustes → Paneles de control → Recursos, registra `/local/mirador-dashboard/mirador-dashboard.js?v=1.0.0` como módulo JavaScript (activa modo avanzado si fuera necesario).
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

Las páginas de pruebas ejecutan las tarjetas reales en un navegador con entidades, imágenes y servicios simulados. A fecha de 1 de enero de 2027, la versión 0.37.10-preview ha superado las 11 suites de navegador (copias, cámaras, fachada, garaje, luces, movimiento/plano, impresora, tamaños, scroll, meteorología y asistente), incluidas 293 comprobaciones de distribución y 37 de impresora. Las comprobaciones de GitHub `verify-bundle` y `validate-marketplace` también pasaron. Se ha instalado y actualizado mediante Marketplace como repositorio personalizado en Home Assistant real. En la VM de pruebas, la migración de 0.37.2-preview a 0.37.10-preview conservó exactamente la configuración anterior y el asistente creó una vista nueva con cinco secciones y mandos bloqueados. Se recuperó el vídeo real Birdseye nativo y en Mirador tras ajustar el latido en reposo de Frigate y reiniciar; la guía contiene pasos de diagnóstico. No se afirma compatibilidad con todas las versiones ni estabilidad prolongada; se comprobó también la desinstalación completa del recurso y reinstalación de la misma versión en la VM, sin perder configuración ni duplicar el recurso.

La compilación candidata 1.0.0 (solo cambio de identificador en el JavaScript) superó de nuevo las once suites de navegador con datos simulados. La compilación local 1.0.0 también se comprobó en Home Assistant OS 2026.12.4: carga con un único recurso, navegación, lectura de entidades reales y editor de copias con la versión correcta, manteniendo los mandos bloqueados. Las pruebas de instalación y actualización mediante Marketplace, restauración de copias y reproducción real de vídeo corresponden a 0.37.10-preview. La instalación de 1.0.0 desde Marketplace y la estabilidad prolongada del vídeo aún no están verificadas.

## English summary

Mirador Dashboard is a collection of visual Lovelace cards for Home Assistant: energy, a configurable 3D floor plan, lights, climate, power consumption, cameras/Frigate, a fuel tank and 3D printing. The visual setup wizard is currently in Spanish. This is a preview candidate, not yet listed in the Marketplace catalog.

## Licencia

El titular ha elegido **GNU General Public License, versión 3 (GPL-3.0-only)** para el código original de Mirador. Consulta el [texto de la licencia](LICENSE) y el [alcance y avisos](NOTICE.md).

Las ocho ilustraciones de catálogo y las animaciones fueron generadas con ChatGPT para Mirador. Shaulo ha elegido GPL-3.0-only para el código y las ilustraciones genéricas, en la medida en que dispone de derechos para concederla. Las fotografías, configuraciones y señales de cámara de los usuarios quedan excluidas de la licencia de Mirador. El GIF de fachada es una excepción de presentación, con derechos separados (ver NOTICE.md). Esta versión no está aprobada para el catálogo de Marketplace; queda pendiente de candidatura al catálogo; la reinstalación del paquete ya se ha comprobado en la VM de pruebas.
