class PhysicsController {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.objectCount = 0;
    this.objectTemplates = [
      { type: 'box', color: '#E74C3C', mass: 1, scale: { x: 1, y: 1, z: 1 } },
      { type: 'box', color: '#3498DB', mass: 1.5, scale: { x: 1, y: 1, z: 1 } },
      { type: 'sphere', color: '#F39C12', mass: 0.8, radius: 0.5 },
      { type: 'sphere', color: '#2ECC71', mass: 1.2, radius: 0.6 },
      { type: 'cylinder', color: '#9B59B6', mass: 1, radius: 0.4, height: 1.2 },
      { type: 'cylinder', color: '#E67E22', mass: 1.3, radius: 0.3, height: 1.5 },
      { type: 'box', color: '#1ABC9C', mass: 2, scale: { x: 1.2, y: 0.5, z: 1.2 } },
      { type: 'sphere', color: '#8E44AD', mass: 0.6, radius: 0.4 }
    ];
    
    // Object pooling system
    this.objectPool = {
      box: [],
      sphere: [],
      cylinder: []
    };
    this.poolSize = 10;
    this.maxActiveObjects = 30;
    
    this.init();
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      this.camera = document.querySelector('a-camera');
      
      if (this.scene && this.camera && this.scene.hasLoaded) {
        clearInterval(checkScene);
        this.setupKeyboardControls();
        this.updateObjectCount();
        this.startFPSCounter();
        this.initializeObjectPool();
      }
    }, 100);
  }

  initializeObjectPool() {
    // Pre-create pool of inactive objects for reuse
    const container = document.getElementById('physics-objects');
    if (!container) return;
    
    ['box', 'sphere', 'cylinder'].forEach(type => {
      for (let i = 0; i < this.poolSize; i++) {
        const template = this.objectTemplates.find(t => t.type === type) || this.objectTemplates[0];
        const entity = this.createPhysicsObject(template);
        
        // Start inactive (far away and sleeping)
        entity.setAttribute('position', '0 -100 0');
        entity.setAttribute('visible', 'false');
        if (entity.body) {
          entity.body.setActivationState(0); // Force sleep
        }
        
        this.objectPool[type].push({
          entity: entity,
          active: false
        });
        
        container.appendChild(entity);
      }
    });
  }

  getFromPool(type) {
    if (!this.objectPool[type]) return null;
    
    // Find inactive object
    const pooled = this.objectPool[type].find(obj => !obj.active);
    if (pooled) {
      pooled.active = true;
      pooled.entity.setAttribute('visible', 'true');
      return pooled.entity;
    }
    
    return null;
  }

  returnToPool(entity) {
    const tagName = entity.tagName.toLowerCase().replace('a-', '');
    if (!this.objectPool[tagName]) return;
    
    const pooled = this.objectPool[tagName].find(obj => obj.entity === entity);
    if (pooled) {
      pooled.active = false;
      entity.setAttribute('visible', 'false');
      entity.setAttribute('position', '0 -100 0');
      
      // Reset physics
      if (entity.body) {
        entity.body.setLinearVelocity(0, 0, 0);
        entity.body.setAngularVelocity(0, 0, 0);
        entity.body.setActivationState(0); // Sleep
      }
    }
  }

  startFPSCounter() {
    let lastTime = performance.now();
    let frames = 0;
    const fpsElement = document.getElementById('fps-counter');
    
    const updateFPS = () => {
      frames++;
      const now = performance.now();
      
      if (now >= lastTime + 1000) {
        if (fpsElement) {
          fpsElement.textContent = frames;
        }
        frames = 0;
        lastTime = now;
      }
      
      requestAnimationFrame(updateFPS);
    };
    
    updateFPS();
  }

  setupKeyboardControls() {
    document.addEventListener('keydown', (event) => {
      if (['Space', 'KeyR'].includes(event.code)) {
        event.preventDefault();
      }

      switch(event.code) {
        case 'Space':
          this.spawnRandomObject();
          break;
        case 'KeyR':
          this.resetScene();
          break;
      }
    });
  }

  spawnRandomObject() {
    if (!this.scene || !this.camera) return;
    
    // Check object limit
    const activeObjects = document.querySelectorAll('.physics-object[visible="true"]').length;
    if (activeObjects >= this.maxActiveObjects) {
      console.warn('Max object limit reached');
      return;
    }

    const template = this.objectTemplates[Math.floor(Math.random() * this.objectTemplates.length)];
    
    // Try to get from pool first
    let entity = this.getFromPool(template.type);
    
    // If pool exhausted, create new (should be rare)
    if (!entity) {
      entity = this.createPhysicsObject(template);
      const container = document.getElementById('physics-objects');
      container.appendChild(entity);
    } else {
      // Update pooled object properties
      entity.setAttribute('color', template.color);
      const ammoBody = entity.getAttribute('ammo-body');
      entity.setAttribute('ammo-body', {
        ...ammoBody,
        mass: template.mass
      });
    }
    
    const cameraWorldPos = new THREE.Vector3();
    const cameraWorldDir = new THREE.Vector3();
    
    this.camera.object3D.getWorldPosition(cameraWorldPos);
    this.camera.object3D.getWorldDirection(cameraWorldDir);
    
    const spawnDistance = 2;
    const spawnPos = cameraWorldPos.clone().add(
      cameraWorldDir.multiplyScalar(spawnDistance)
    );

    entity.setAttribute('position', `${spawnPos.x} ${spawnPos.y} ${spawnPos.z}`);
    
    // Wait for physics to stabilize, then apply velocity
    setTimeout(() => {
      if (entity.body) {
        entity.body.activate(true); // Wake up
        const vel = cameraWorldDir.normalize().multiplyScalar(3);
        entity.body.setLinearVelocity(vel.x, vel.y, vel.z);
      }
    }, 100);
    
    this.objectCount++;
    this.updateObjectCount();
  }

  createPhysicsObject(template) {
    let entity;

    switch(template.type) {
      case 'box':
        entity = document.createElement('a-box');
        if (template.scale) {
          entity.setAttribute('scale', `${template.scale.x} ${template.scale.y} ${template.scale.z}`);
        }
        break;
      
      case 'sphere':
        entity = document.createElement('a-sphere');
        entity.setAttribute('radius', template.radius);
        break;
      
      case 'cylinder':
        entity = document.createElement('a-cylinder');
        entity.setAttribute('radius', template.radius);
        entity.setAttribute('height', template.height);
        break;
      
      default:
        entity = document.createElement('a-box');
    }

    // Use ammo-body with optimized settings
    entity.setAttribute('ammo-body', `
      type: dynamic; 
      mass: ${template.mass}; 
      linearDamping: 0.01; 
      angularDamping: 0.01; 
      emitCollisionEvents: true;
      activationState: active
    `);
    entity.setAttribute('ammo-shape', `type: ${template.type === 'box' ? 'box' : template.type}`);
    entity.setAttribute('color', template.color);
    entity.setAttribute('shadow', 'cast: true; receive: true');
    entity.setAttribute('grabbable', '');
    entity.classList.add('physics-object');
    entity.setAttribute('material', 'roughness: 0.9; metalness: 0.1');

    return entity;
  }

  resetScene() {
    const container = document.getElementById('physics-objects');
    if (!container) return;

    const allObjects = Array.from(container.querySelectorAll('.physics-object'));

    const originalPositions = [
      { x: -3, y: 3, z: -5 },
      { x: -1.5, y: 4, z: -5 },
      { x: 0, y: 5, z: -5 },
      { x: 1.5, y: 6, z: -5 },
      { x: 3, y: 4.5, z: -5 },
      { x: -4, y: 3.5, z: -3 },
      { x: 4, y: 3.5, z: -3 },
      { x: 0, y: 4, z: -2 }
    ];

    allObjects.forEach((obj, index) => {
      if (index < 8 && obj.body) {
        const pos = originalPositions[index];
        obj.body.position.set(pos.x, pos.y, pos.z);
        obj.body.quaternion.set(0, 0, 0, 1);
        obj.body.velocity.set(0, 0, 0);
        obj.body.angularVelocity.set(0, 0, 0);
      } else if (index >= 8) {
        obj.remove();
      }
    });

    this.objectCount = 8;
    this.updateObjectCount();
  }

  updateObjectCount() {
    const countElement = document.getElementById('object-count');
    if (countElement) {
      const allObjects = document.querySelectorAll('.physics-object');
      countElement.textContent = allObjects.length;
    }
  }
}

const physicsController = new PhysicsController();
window.physicsController = physicsController;