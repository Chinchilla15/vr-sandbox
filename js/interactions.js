
class InteractionController {
  constructor() {
    this.heldObject = null;
    this.throwForce = 15;
    this.camera = null;
    this.scene = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    // Performance & reliability improvements
    this.maxGrabDistance = 8;
    this.raycaster.far = this.maxGrabDistance;
    this.hoveredObject = null;
    this.lastMouseMove = 0;
    this.mouseMoveThrottle = 16; // ~60fps
    this.lastGrabAttempt = 0;
    this.grabCooldown = 100;
    this.meshCache = new Map();
    this.meshCacheValid = false;
    
    this.init();
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      this.camera = document.querySelector('a-camera');
      
      if (this.scene && this.camera && this.scene.hasLoaded) {
        clearInterval(checkScene);
        this.setupInteractions();
        this.invalidateMeshCache();
      }
    }, 100);
  }

  setupInteractions() {
    const canvas = this.scene.canvas;
    
    canvas.addEventListener('click', (event) => {
      if (this.heldObject) {
        this.releaseObject();
      } else {
        this.grabObject(event);
      }
    });
    
    // Throttled mousemove for performance
    canvas.addEventListener('mousemove', (event) => {
      const now = performance.now();
      if (now - this.lastMouseMove > this.mouseMoveThrottle) {
        this.updateCrosshairHover(event);
        this.lastMouseMove = now;
      }
    });
    
    // Invalidate mesh cache when objects are added/removed
    const observer = new MutationObserver(() => {
      this.invalidateMeshCache();
    });
    
    const container = document.getElementById('physics-objects');
    if (container) {
      observer.observe(container, { childList: true, subtree: true });
    }
  }

  invalidateMeshCache() {
    this.meshCacheValid = false;
    this.meshCache.clear();
  }

  rebuildMeshCache() {
    this.meshCache.clear();
    const grabbables = document.querySelectorAll('[grabbable]');
    
    grabbables.forEach(el => {
      if (!el.object3D) return;
      
      // Pre-filter by distance using bounding sphere
      const worldPos = new THREE.Vector3();
      el.object3D.getWorldPosition(worldPos);
      const cameraPos = new THREE.Vector3();
      this.camera.object3D.getWorldPosition(cameraPos);
      const distance = worldPos.distanceTo(cameraPos);
      
      if (distance > this.maxGrabDistance * 1.5) return; // Early culling with buffer
      
      el.object3D.traverse(child => {
        if (child.isMesh) {
          this.meshCache.set(child, el);
        }
      });
    });
    
    this.meshCacheValid = true;
  }

  grabObject(event) {
    // Cooldown to prevent double-grab issues
    const now = performance.now();
    if (now - this.lastGrabAttempt < this.grabCooldown) return;
    this.lastGrabAttempt = now;
    
    const rect = this.scene.canvas.getBoundingClientRect();
    
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera.components.camera.camera);
    
    // Rebuild cache if invalid
    if (!this.meshCacheValid) {
      this.rebuildMeshCache();
    }
    
    const meshes = Array.from(this.meshCache.keys());
    console.log('Intento de agarre - mallas en caché:', meshes.length);
    
    if (meshes.length === 0) {
      console.warn('¡Sin objetos agarrables encontrados!');
      return;
    }
    
    const intersects = this.raycaster.intersectObjects(meshes, false);
    console.log('Intersecciones de raycast:', intersects.length);
    
    if (intersects.length > 0) {
      const closestHit = intersects[0];
      const element = this.meshCache.get(closestHit.object);
      
      console.log('Hit element:', element, 'distance:', closestHit.distance);
      
      // Distance validation
      if (closestHit.distance > this.maxGrabDistance) {
        this.showFeedback('Demasiado lejos');
        return;
      }
      
      // State validation - ensure object isn't already grabbed
      if (element && element.components.grabbable) {
        console.log('Element has grabbable component, isGrabbed:', element.components.grabbable.isGrabbed);
        
        if (!element.components.grabbable.isGrabbed) {
          this.heldObject = element;
          console.log('Emitting grab event');
          this.heldObject.emit('grab', { camera: this.camera });
          
          const ammoBody = this.heldObject.getAttribute('ammo-body');
          const mass = ammoBody ? ammoBody.mass : 1;
          
          if (window.visualEffects) {
            window.visualEffects.createGrabEffect(this.heldObject);
          }
          
          this.showFeedback(`Agarrado ${mass.toFixed(1)}kg`);
        } else {
          console.warn('Object already grabbed');
        }
      } else {
        console.warn('Element missing grabbable component');
      }
    } else {
      console.log('No intersections found');
    }
  }

  releaseObject() {
    if (!this.heldObject) return;
    
    // Validate object is still in grabbed state
    if (!this.heldObject.components.grabbable || !this.heldObject.components.grabbable.isGrabbed) {
      this.heldObject = null;
      return;
    }
    
    const direction = new THREE.Vector3();
    this.camera.object3D.getWorldDirection(direction);
    direction.y += 0.2;
    direction.normalize();
    
    const ammoBody = this.heldObject.getAttribute('ammo-body');
    const mass = ammoBody ? ammoBody.mass : 1;
    
    this.heldObject.emit('release', { 
      direction: direction,
      speed: this.throwForce,
      mass: mass
    });
    
    const throwSpeed = this.throwForce / Math.sqrt(mass * 0.8);
    
    if (window.visualEffects) {
      window.visualEffects.removeGrabEffect(this.heldObject);
      
      if (throwSpeed > 10) {
        window.visualEffects.createMotionTrail(this.heldObject);
      }
    }
    
    if (mass > 3) {
      this.shakeCamera(0.02, 100);
    }
    
    this.showFeedback(`Lanzado a ${throwSpeed.toFixed(1)} m/s`);
    this.heldObject = null;
  }

  updateCrosshairHover(event) {
    const rect = this.scene.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera.components.camera.camera);
    
    // Rebuild cache if needed
    if (!this.meshCacheValid) {
      this.rebuildMeshCache();
    }
    
    const meshes = Array.from(this.meshCache.keys());
    const intersects = this.raycaster.intersectObjects(meshes, false);
    
    const crosshair = document.getElementById('crosshair');
    if (!crosshair) return;
    
    // Different states: holding, hovering, idle
    if (this.heldObject) {
      // Holding state
      crosshair.setAttribute('color', '#F39C12');
      crosshair.setAttribute('radius-outer', '0.020');
      crosshair.setAttribute('radius-inner', '0.010');
    } else if (intersects.length > 0 && intersects[0].distance <= this.maxGrabDistance) {
      // Hovering over grabbable object
      this.hoveredObject = this.meshCache.get(intersects[0].object);
      crosshair.setAttribute('color', '#2ECC71');
      crosshair.setAttribute('radius-outer', '0.018');
      crosshair.setAttribute('radius-inner', '0.008');
      
      // Pulse animation
      crosshair.setAttribute('animation__pulse', {
        property: 'radius-outer',
        to: '0.022',
        dur: 600,
        dir: 'alternate',
        loop: true,
        easing: 'easeInOutSine'
      });
    } else {
      // Idle state
      this.hoveredObject = null;
      crosshair.setAttribute('color', '#16A085');
      crosshair.setAttribute('radius-outer', '0.012');
      crosshair.setAttribute('radius-inner', '0.008');
      crosshair.removeAttribute('animation__pulse');
    }
  }

  shakeCamera(intensity, duration) {
    const originalPos = this.camera.getAttribute('position');
    let elapsed = 0;
    const interval = 16;
    
    const shake = setInterval(() => {
      if (elapsed >= duration) {
        clearInterval(shake);
        this.camera.setAttribute('position', originalPos);
        return;
      }
      
      const x = originalPos.x + (Math.random() - 0.5) * intensity;
      const y = originalPos.y + (Math.random() - 0.5) * intensity;
      const z = originalPos.z + (Math.random() - 0.5) * intensity;
      
      this.camera.setAttribute('position', { x, y, z });
      elapsed += interval;
    }, interval);
  }

  showFeedback(message) {
    const existing = document.querySelector('.feedback');
    if (existing) existing.remove();
    
    const feedback = document.createElement('div');
    feedback.className = 'feedback';
    feedback.textContent = message;
    document.body.appendChild(feedback);

    setTimeout(() => feedback.remove(), 1200);
  }
}

const interactionController = new InteractionController();
window.interactionController = interactionController;