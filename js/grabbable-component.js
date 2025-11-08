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
    this.stateTransitioning = false;
    this.releaseTimeout = null;
    this.bodyReady = false;
    
    this.el.addEventListener('body-loaded', () => {
      console.log('Cuerpo cargado para', this.el);
      const ammoBody = this.el.getAttribute('ammo-body');
      if (ammoBody) {
        this.originalMass = ammoBody.mass || 1;
        this.originalType = ammoBody.type || 'dynamic';
      }
      this.bodyReady = true;
    });
    
    setTimeout(() => {
      if (!this.bodyReady && this.el.body) {
        console.log('Cuerpo encontrado vía fallback para', this.el);
        const ammoBody = this.el.getAttribute('ammo-body');
        if (ammoBody) {
          this.originalMass = ammoBody.mass || 1;
          this.originalType = ammoBody.type || 'dynamic';
        }
        this.bodyReady = true;
      }
    }, 500);
    
    this.el.addEventListener('grab', this.onGrab.bind(this));
    this.el.addEventListener('release', this.onRelease.bind(this));
  },

  onGrab: function (evt) {
    if (this.isGrabbed || this.stateTransitioning) return;
    
    if (!this.bodyReady) {
      console.warn('Cuerpo no está listo, intentando agarrar de todos modos');
      if (!this.el.body) {
        console.error('No se puede agarrar - sin cuerpo de física');
        return;
      }
    }
    
    this.stateTransitioning = true;
    this.isGrabbed = true;
    this.camera = evt.detail.camera;
    this.lastPosition.copy(this.el.object3D.position);
    
    if (this.releaseTimeout) {
      clearTimeout(this.releaseTimeout);
      this.releaseTimeout = null;
    }
    
    if (this.el.body) {
      this.el.body.setCollisionFlags(2); // CF_KINEMATIC_OBJECT
      this.el.body.setActivationState(4); // DISABLE_DEACTIVATION
      
      const zeroVec = new Ammo.btVector3(0, 0, 0);
      this.el.body.setLinearVelocity(zeroVec);
      this.el.body.setAngularVelocity(zeroVec);
      Ammo.destroy(zeroVec);
    }
    
    // Visual feedback
    const color = this.el.getAttribute('color');
    this.el.setAttribute('material', {
      emissive: '#FFFFFF',
      emissiveIntensity: 0.5
    });
    
    if (window.audioController && window.audioController.initialized) {
      window.audioController.playGrab(this.originalMass);
    }
    
    this.stateTransitioning = false;
  },

  onRelease: function (evt) {
    if (!this.isGrabbed || this.stateTransitioning) return;
    
    this.stateTransitioning = true;
    const throwDirection = evt.detail.direction;
    const throwSpeed = evt.detail.speed;
    
    this.releaseTimeout = setTimeout(() => {
      if (this.el.body) {
        this.el.body.setCollisionFlags(0);
        this.el.body.setActivationState(1);
        this.el.body.activate(true);
        
        const adjustedSpeed = throwSpeed / Math.sqrt(this.originalMass * 0.8);
        const throwVel = throwDirection.clone().multiplyScalar(adjustedSpeed);
        
        const vel = new Ammo.btVector3(throwVel.x, throwVel.y, throwVel.z);
        this.el.body.setLinearVelocity(vel);
        Ammo.destroy(vel);
        
        const spin = 10 / Math.sqrt(this.originalMass);
        const angVel = new Ammo.btVector3(
          (Math.random() - 0.5) * spin,
          (Math.random() - 0.5) * spin,
          (Math.random() - 0.5) * spin
        );
        this.el.body.setAngularVelocity(angVel);
        Ammo.destroy(angVel);
      }
      
      this.stateTransitioning = false;
    }, 50);
    
    const color = this.el.getAttribute('color');
    this.el.setAttribute('material', {
      emissive: color,
      emissiveIntensity: 0.08
    });
    
    if (window.audioController && window.audioController.initialized) {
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
    
    if (this.el.body) {
      const transform = new Ammo.btTransform();
      transform.setIdentity();
      transform.setOrigin(new Ammo.btVector3(newPos.x, newPos.y, newPos.z));
      
      const quat = this.el.object3D.quaternion;
      const btQuat = new Ammo.btQuaternion(quat.x, quat.y, quat.z, quat.w);
      transform.setRotation(btQuat);
      
      this.el.body.setWorldTransform(transform);
      this.el.body.getMotionState().setWorldTransform(transform);
      
      // Clean up Ammo objects
      Ammo.destroy(transform);
      Ammo.destroy(transform);
    }
    
    this.velocity.copy(newPos).sub(this.lastPosition).multiplyScalar(60);
    this.lastPosition.copy(newPos);
  },
  
  remove: function () {
    if (this.releaseTimeout) {
      clearTimeout(this.releaseTimeout);
    }
  }
});
