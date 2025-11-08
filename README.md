# Entorno de Física VR

Espacio de juego de física interactivo basado en web, construido con A-Frame y Ammo.js.

## Inicio Rápido

1. Abre `index.html` en un navegador moderno (Chrome recomendado)
2. **Haz clic en cualquier lugar** para habilitar el audio
3. Observa cómo los objetos caen e interactúan con física real
4. ¡Agarra, lanza y experimenta!

## Controles

-   **WASD** - Mover por la escena
-   **Mouse** - Mirar alrededor
-   **Clic en objeto** - Agarrar y sostener
-   **Clic de nuevo** - Lanzar objeto
-   **Espacio** - Crear objeto aleatorio
-   **R** - Reiniciar escena

## Características

✅ Simulación de física en tiempo real con gravedad y colisiones  
✅ Mecánicas interactivas de agarrar y lanzar  
✅ Audio espacial retroalimentativo  
✅ Sistema de efectos visuales y materiales  
✅ Monitoreo de rendimiento (contador FPS)  
✅ Controles responsivos

## Stack Técnico

-   **A-Frame 1.4.2** - Framework WebVR
-   **Ammo.js** - Motor de física
-   **Web Audio API** - Síntesis de sonido procedural
-   **Three.js** - Renderizado 3D (vía A-Frame)

## Requisitos del Navegador

-   Navegador moderno con soporte WebGL 2.0
-   Chrome 90+ recomendado
-   Funciona en escritorio y móvil

## Rendimiento

Optimizado para 60fps en hardware moderno. El contador de FPS se muestra en la esquina superior izquierda.

## Arquitectura

El proyecto utiliza un sistema de física basado en componentes:

-   **Modo Cinemático** - Objetos agarrados se mueven manualmente
-   **Modo Dinámico** - Objetos liberados son controlados por física
-   **Ammo.js Driver** - Motor de física estable compatible con A-Frame 1.4.2

---

Construido con atención al detalle y diseñado para experimentación.
