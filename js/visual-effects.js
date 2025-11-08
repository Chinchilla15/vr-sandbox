class VisualEffectsController {
  constructor() {
    this.scene = null;
    this.initialized = false;
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      if (this.scene && this.scene.hasLoaded) {
        clearInterval(checkScene);
        this.enhanceMaterials();
        this.setupCollisionEffects();
        this.initialized = true;
      }
    }, 100);
  }

  enhanceMaterials() {
    const objects = document.querySelectorAll('.physics-object');
    
    objects.forEach(obj => {
      const color = obj.getAttribute('color');
      const currentMaterial = obj.getAttribute('material') || {};
      
      obj.setAttribute('material', {
        ...currentMaterial,
        color: color,
        emissive: color,
        emissiveIntensity: 0.05
      });
    });
  }

  setupCollisionEffects() {
    const objects = document.querySelectorAll('[dynamic-body]');
    objects.forEach(obj => {
      obj.addEventListener('collide', (e) => this.handleCollision(e));
    });
  }

  handleCollision(event) {
    const detail = event.detail;
    if (!detail.body) return;
    
    const velocity = detail.body.velocity;
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);
    
    if (speed > 2) {
      this.flashObject(event.target);
    }
  }

  flashObject(obj) {
    if (!obj || !obj.hasAttribute('material')) return;
    
    const color = obj.getAttribute('color');
    const material = obj.getAttribute('material');
    
    obj.setAttribute('material', {
      ...material,
      emissive: '#FFFFFF',
      emissiveIntensity: 0.6
    });
    
    setTimeout(() => {
      obj.setAttribute('material', {
        ...material,
        emissive: color,
        emissiveIntensity: 0.05
      });
    }, 80);
  }

  createGrabEffect(obj) {
    if (!obj) return null;
    
    const ring = document.createElement('a-ring');
    const radius = this.getObjectRadius(obj);
    
    ring.setAttribute('position', '0 0 0');
    ring.setAttribute('radius-inner', radius * 1.1);
    ring.setAttribute('radius-outer', radius * 1.25);
    ring.setAttribute('color', '#2ECC71');
    ring.setAttribute('opacity', '0.7');
    ring.setAttribute('material', 'transparent: true; shader: flat');
    ring.setAttribute('rotation', '90 0 0');
    ring.setAttribute('animation', {
      property: 'rotation',
      to: '90 360 0',
      dur: 2000,
      loop: true,
      easing: 'linear'
    });
    
    obj.appendChild(ring);
    return ring;
  }

  removeGrabEffect(obj) {
    if (!obj) return;
    const ring = obj.querySelector('a-ring');
    if (ring) ring.remove();
  }

  getObjectRadius(obj) {
    const tagName = obj.tagName.toLowerCase();
    if (tagName === 'a-sphere') {
      return parseFloat(obj.getAttribute('radius') || 0.5);
    } else if (tagName === 'a-cylinder') {
      return parseFloat(obj.getAttribute('radius') || 0.5);
    }
    return 0.7;
  }

  createMotionTrail(obj) {
    if (!obj || !obj.object3D) return;
    
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        if (!obj.object3D) return;
        
        const ghost = obj.cloneNode(false);
        const pos = obj.object3D.position.clone();
        
        ghost.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);
        ghost.setAttribute('opacity', '0.3');
        ghost.setAttribute('material', 'transparent: true');
        ghost.removeAttribute('dynamic-body');
        ghost.removeAttribute('grabbable');
        ghost.classList.remove('physics-object');
        
        this.scene.appendChild(ghost);
        
        setTimeout(() => ghost.remove(), 150);
      }, i * 30);
    }
  }
}

const visualEffects = new VisualEffectsController();
visualEffects.init();
window.visualEffects = visualEffects;
