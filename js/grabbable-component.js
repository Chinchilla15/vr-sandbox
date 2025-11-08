AFRAME.registerComponent('grabbable', {
  schema: {
    holdDistance: { type: 'number', default: 2.2 },
    throwMultiplier: { type: 'number', default: 15 }
  },

  init: function () {
    this.isGrabbed = false;
    this.lastPosition = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.camera = null;
    this.originalMass = 1;
    this.originalType = 'dynamic';
    
    this.el.addEventListener('body-loaded', () => {
      const ammoBody = this.el.getAttribute('ammo-body');
      if (ammoBody) {
        this.originalMass = ammoBody.mass || 1;
        this.originalType = ammoBody.type || 'dynamic';
      }
    });
    
    this.el.addEventListener('grab', this.onGrab.bind(this));
    this.el.addEventListener('release', this.onRelease.bind(this));
  },

  onGrab: function (evt) {
    if (this.isGrabbed) return;
    
    this.isGrabbed = true;
    this.camera = evt.detail.camera;
    this.lastPosition.copy(this.el.object3D.position);
    

    const currentBody = this.el.getAttribute('ammo-body');
    this.el.setAttribute('ammo-body', {
      ...currentBody,
      type: 'kinematic'
    });
    
    const color = this.el.getAttribute('color');
    this.el.setAttribute('material', {
      emissive: '#FFFFFF',
      emissiveIntensity: 0.5
    });
    
    if (window.audioController) {
      window.audioController.playGrab(this.originalMass);
    }
  },

  onRelease: function (evt) {
    if (!this.isGrabbed) return;
    
    const throwDirection = evt.detail.direction;
    const throwSpeed = evt.detail.speed;
    

    const currentBody = this.el.getAttribute('ammo-body');
    this.el.setAttribute('ammo-body', {
      ...currentBody,
      type: 'dynamic',
      mass: this.originalMass
    });
    
    setTimeout(() => {
      const body = this.el.body;
      if (body && body.setVelocity) {
        const adjustedSpeed = throwSpeed / Math.sqrt(this.originalMass * 0.8);
        const vel = throwDirection.clone().multiplyScalar(adjustedSpeed);
        body.setVelocity(vel.x, vel.y, vel.z);
        
        const spin = 10 / Math.sqrt(this.originalMass);
        body.setAngularVelocity(
          (Math.random() - 0.5) * spin,
          (Math.random() - 0.5) * spin,
          (Math.random() - 0.5) * spin
        );
      }
    }, 50);
    
    const color = this.el.getAttribute('color');
    this.el.setAttribute('material', {
      emissive: color,
      emissiveIntensity: 0.05
    });
    
    if (window.audioController) {
      window.audioController.playRelease(throwSpeed);
    }
    
    this.isGrabbed = false;
    this.camera = null;
  },

  tick: function () {
    if (!this.isGrabbed || !this.camera) return;
    
    const cameraPos = new THREE.Vector3();
    const cameraDir = new THREE.Vector3();
    
    this.camera.object3D.getWorldPosition(cameraPos);
    this.camera.object3D.getWorldDirection(cameraDir);
    
    const targetPos = cameraPos.clone().add(
      cameraDir.multiplyScalar(this.data.holdDistance)
    );
    
    const currentPos = this.el.object3D.position;
    const lerpFactor = 0.3;
    
    const newPos = new THREE.Vector3(
      currentPos.x + (targetPos.x - currentPos.x) * lerpFactor,
      currentPos.y + (targetPos.y - currentPos.y) * lerpFactor,
      currentPos.z + (targetPos.z - currentPos.z) * lerpFactor
    );
    
    this.el.object3D.position.copy(newPos);
    
    this.velocity.copy(newPos).sub(this.lastPosition).multiplyScalar(60);
    this.lastPosition.copy(newPos);
  }
});
