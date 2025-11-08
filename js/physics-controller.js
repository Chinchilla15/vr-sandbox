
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
      }
    }, 100);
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

    const template = this.objectTemplates[Math.floor(Math.random() * this.objectTemplates.length)];
    const entity = this.createPhysicsObject(template);
    
    const cameraWorldPos = new THREE.Vector3();
    const cameraWorldDir = new THREE.Vector3();
    
    this.camera.object3D.getWorldPosition(cameraWorldPos);
    this.camera.object3D.getWorldDirection(cameraWorldDir);
    
    const spawnDistance = 2;
    const spawnPos = cameraWorldPos.clone().add(
      cameraWorldDir.multiplyScalar(spawnDistance)
    );

    entity.setAttribute('position', `${spawnPos.x} ${spawnPos.y} ${spawnPos.z}`);
    
    const container = document.getElementById('physics-objects');
    container.appendChild(entity);
    
    setTimeout(() => {
      if (entity.body) {
        const vel = cameraWorldDir.normalize().multiplyScalar(3);
        entity.body.velocity.set(vel.x, vel.y, vel.z);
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

    entity.setAttribute('dynamic-body', `mass: ${template.mass}; linearDamping: 0.05; angularDamping: 0.05`);
    entity.setAttribute('color', template.color);
    entity.setAttribute('shadow', '');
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