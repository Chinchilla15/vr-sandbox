
class InteractionController {
  constructor() {
    this.heldObject = null;
    this.throwForce = 15;
    this.camera = null;
    this.scene = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    this.init();
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      this.camera = document.querySelector('a-camera');
      
      if (this.scene && this.camera && this.scene.hasLoaded) {
        clearInterval(checkScene);
        this.setupInteractions();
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
    
    canvas.addEventListener('mousemove', (event) => {
      this.updateCrosshairHover(event);
    });
  }

  grabObject(event) {
    const rect = this.scene.canvas.getBoundingClientRect();
    
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera.components.camera.camera);
    
    const grabbables = document.querySelectorAll('[grabbable]');
    const meshes = [];
    
    grabbables.forEach(el => {
      if (el.object3D) {
        el.object3D.traverse(child => {
          if (child.isMesh) {
            meshes.push({ mesh: child, element: el });
          }
        });
      }
    });
    
    let closestHit = null;
    let closestDist = Infinity;
    
    meshes.forEach(({ mesh, element }) => {
      const intersects = this.raycaster.intersectObject(mesh, false);
      if (intersects.length > 0 && intersects[0].distance < closestDist) {
        closestDist = intersects[0].distance;
        closestHit = element;
      }
    });
    
    if (closestHit) {
      this.heldObject = closestHit;
      this.heldObject.emit('grab', { camera: this.camera });
      
      const ammoBody = this.heldObject.getAttribute('ammo-body');
      const mass = ammoBody ? ammoBody.mass : 1;
      
      if (window.visualEffects) {
        window.visualEffects.createGrabEffect(this.heldObject);
      }
      
      this.showFeedback(`Agarrado ${mass.toFixed(1)}kg`);
    }
  }

  releaseObject() {
    if (!this.heldObject) return;
    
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
    
    const grabbables = document.querySelectorAll('[grabbable]');
    const meshes = [];
    
    grabbables.forEach(el => {
      if (el.object3D) {
        el.object3D.traverse(child => {
          if (child.isMesh) meshes.push(child);
        });
      }
    });
    
    const intersects = this.raycaster.intersectObjects(meshes, false);
    const crosshair = document.getElementById('crosshair');
    
    if (intersects.length > 0 || this.heldObject) {
      crosshair.setAttribute('color', '#2ECC71');
      crosshair.setAttribute('radius-outer', '0.018');
    } else {
      crosshair.setAttribute('color', '#16A085');
      crosshair.setAttribute('radius-outer', '0.012');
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