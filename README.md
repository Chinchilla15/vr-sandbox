# Laboratorio de Física VR

Laboratorio de física educativo e interactivo en realidad virtual, construido con A-Frame y Ammo.js.

## Inicio Rápido

1. Abre `index.html` en un navegador moderno (Chrome recomendado)
2. **Haz clic en cualquier lugar** para habilitar el audio
3. Explora las estaciones de aprendizaje marcadas con plataformas brillantes
4. Agarra objetos, experimenta y descubre conceptos de física.

## Controles

-   **WASD** - Mover por la escena
-   **Mouse** - Mirar alrededor
-   **Clic en objeto** - Agarrar y sostener
-   **Clic de nuevo** - Lanzar objeto
-   **Espacio** - Crear objeto aleatorio
-   **R** - Reiniciar escena

## Características

✅ **Simulación de física en tiempo real** - Gravedad, colisiones y fuerzas realistas  
✅ **Estaciones de aprendizaje interactivas** - Experimenta con masa, fricción y momentum  
✅ **Visualización de física** - Flechas de velocidad y etiquetas de masa en tiempo real  
✅ **Sistema de tutoriales** - Pistas contextuales y guías no intrusivas  
✅ **Audio espacial** - Retroalimentación procedural según interacciones  
✅ **Efectos visuales** - Sistema de partículas y materiales mejorados  
✅ **Optimizado** - Sistema de pooling de objetos para 60fps estables

## Estaciones de Aprendizaje

### 1. Masa y Gravedad

Descubre que todos los objetos caen a la misma velocidad sin importar su masa. Experimenta con esferas de 0.5kg, 2kg y 5kg.

### 2. Fuerzas de Fricción

Aprende cómo la fricción se opone al movimiento. Desliza objetos por rampas con diferentes coeficientes de fricción.

### 3. Torque y Balance

Comprende el concepto de torque (Torque = Fuerza × Distancia) usando un balancín interactivo.

## Stack Técnico

-   **A-Frame 1.4.2** - Framework WebVR
-   **Ammo.js** - Motor de física (port de Bullet Physics)
-   **Web Audio API** - Síntesis de sonido procedural
-   **Three.js** - Renderizado 3D (vía A-Frame)

## Requisitos del Navegador

-   Navegador moderno con soporte WebGL 2.0
-   Chrome 90+ recomendado
-   Funciona en escritorio y móvil

## Rendimiento

Optimizado para 60fps en hardware moderno mediante:

-   Sistema de pooling de objetos (límite de 30 objetos activos)
-   Actualización de visualizaciones de física a 10fps
-   Pooling de partículas (30 partículas reutilizables)
-   Caché de mallas para raycasting

El contador de FPS se muestra en la esquina superior izquierda.

## Arquitectura

El proyecto utiliza un sistema de física basado en componentes:

-   **Modo Cinemático** - Objetos agarrados se mueven manualmente sin afectación de física
-   **Modo Dinámico** - Objetos liberados son controlados por el motor de física
-   **Ammo.js Driver** - Integración estable con A-Frame 1.4.2

### Componentes Principales

-   `education-controller.js` - Orquestador de todas las características educativas
-   `grabbable-component.js` - Sistema de agarre y lanzamiento con API correcta de Ammo.js
-   `interactions.js` - Raycasting y gestión de interacciones
-   `physics-controller.js` - Pooling de objetos y gestión de la escena
-   `visual-effects.js` - Sistema de partículas y efectos visuales
-   `audio-controller.js` - Audio procedural y retroalimentación sonora
-   `interactive-objects.js` - Componentes de rampa y balancín

---

Construido con atención al detalle y diseñado para aprendizaje experimental.
