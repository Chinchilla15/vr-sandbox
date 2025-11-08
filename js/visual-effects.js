class VisualEffectsController {
  constructor() {
    this.scene = null;
    this.initialized = false;
    this.particlePool = [];
    this.particlePoolSize = 30;
    this.lastParticleTime = 0;
    this.particleCooldown = 200; // ms between particle emissions
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      if (this.scene && this.scene.hasLoaded) {
        clearInterval(checkScene);
        this.enhanceMaterials();
        this.setupCollisionEffects();
        this.initializeParticlePool();
        this.initialized = true;
      }
    }, 100);
  }

  initializeParticlePool() {
    // Pre-create particle entities for performance
    for (let i = 0; i < this.particlePoolSize; i++) {
      const particle = document.createElement('a-sphere');
      particle.setAttribute('radius', '0.05');
      particle.setAttribute('material', 'shader: flat; transparent: true');
      particle.setAttribute('visible', 'false');
      this.scene.appendChild(particle);
      this.particlePool.push({
        entity: particle,
        active: false
      });
    }
  }

  getParticleFromPool() {
    return this.particlePool.find(p => !p.active);
  }

  emitParticles(position, color, count = 5) {
    const now = performance.now();
    if (now - this.lastParticleTime < this.particleCooldown) return;
    this.lastParticleTime = now;
    
    for (let i = 0; i < count; i++) {
      const pooled = this.getParticleFromPool();
      if (!pooled) break;
      
      pooled.active = true;
      const particle = pooled.entity;
      
      // Random direction
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 1.5 + 0.5,
        (Math.random() - 0.5) * 2
      );
      
      particle.setAttribute('position', `${position.x} ${position.y} ${position.z}`);
      particle.setAttribute('color', color);
      particle.setAttribute('opacity', '0.8');
      particle.setAttribute('visible', 'true');
      
      // Animate particle
      this.animateParticle(particle, velocity, pooled);
    }
  }

  animateParticle(particle, velocity, pooled) {
    const startTime = performance.now();
    const lifetime = 400; // ms
    const gravity = -0.01;
    
    const animate = () => {
      const elapsed = performance.now() - startTime;
      if (elapsed >= lifetime) {
        particle.setAttribute('visible', 'false');
        pooled.active = false;
        return;
      }
      
      const progress = elapsed / lifetime;
      const pos = particle.getAttribute('position');
      
      // Update position with velocity and gravity
      velocity.y += gravity;
      particle.setAttribute('position', {
        x: pos.x + velocity.x * 0.016,
        y: pos.y + velocity.y * 0.016,
        z: pos.z + velocity.z * 0.016
      });
      
      // Fade out
      particle.setAttribute('opacity', 0.8 * (1 - progress));
      
      requestAnimationFrame(animate);
    };
    
    animate();
  }

  enhanceMaterials() {
    const objects = document.querySelectorAll('.physics-object');
    
    objects.forEach(obj => {
      const color = obj.getAttribute('color');
      const currentMaterial = obj.getAttribute('material') || {};
      
      // Enhanced material with subtle imperfections
      obj.setAttribute('material', {
        ...currentMaterial,
        color: color,
        emissive: color,
        emissiveIntensity: 0.08,
        roughness: 0.85 + Math.random() * 0.15, // Slight variation
        metalness: 0.05 + Math.random() * 0.1
      });
    });
  }

  setupCollisionEffects() {
    const objects = document.querySelectorAll('[ammo-body]');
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
      
      // Emit particles on strong impacts
      if (speed > 4 && event.target.object3D) {
        const pos = new THREE.Vector3();
        event.target.object3D.getWorldPosition(pos);
        const color = event.target.getAttribute('color') || '#FFFFFF';
        
        const particleCount = Math.min(Math.floor(speed / 2), 8);
        this.emitParticles(pos, color, particleCount);
      }
    }
  }

  flashObject(obj) {
    if (!obj || !obj.hasAttribute('material')) return;
    
    const color = obj.getAttribute('color');
    const material = obj.getAttribute('material');
    
    obj.setAttribute('material', {
      ...material,
      emissive: '#FFFFFF',
      emissiveIntensity: 0.8
    });
    
    setTimeout(() => {
      obj.setAttribute('material', {
        ...material,
        emissive: color,
        emissiveIntensity: 0.08
      });
    }, 100);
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
    
    const trailLength = 3;
    const interval = 40;
    
    for (let i = 0; i < trailLength; i++) {
      setTimeout(() => {
        if (!obj.object3D) return;
        
        const pos = obj.object3D.position.clone();
        const color = obj.getAttribute('color');
        
        // Use particle system instead of cloning
        this.emitParticles(pos, color, 2);
      }, i * interval);
    }
  }
}

const visualEffects = new VisualEffectsController();
visualEffects.init();
window.visualEffects = visualEffects;
