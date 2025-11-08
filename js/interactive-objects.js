// Ramp Component - Inclined plane for physics demonstrations
AFRAME.registerComponent('ramp', {
  schema: {
    width: { type: 'number', default: 3 },
    length: { type: 'number', default: 4 },
    height: { type: 'number', default: 1.5 },
    friction: { type: 'number', default: 0.4 },
    color: { type: 'color', default: '#7F8C8D' }
  },

  init: function () {
    this.createRamp();
  },

  createRamp: function () {
    const data = this.data;
    
    // Create the inclined plane mesh
    const angle = Math.atan(data.height / data.length);
    const hypotenuse = Math.sqrt(data.length * data.length + data.height * data.height);
    
    // Main ramp surface
    const rampPlane = document.createElement('a-box');
    rampPlane.setAttribute('width', data.width);
    rampPlane.setAttribute('depth', hypotenuse);
    rampPlane.setAttribute('height', 0.2);
    rampPlane.setAttribute('color', data.color);
    rampPlane.setAttribute('material', `
      roughness: ${data.friction}; 
      metalness: 0.1;
      color: ${data.color};
    `);
    rampPlane.setAttribute('shadow', 'cast: true; receive: true');
    
    // Position and rotate
    const xOffset = 0;
    const yOffset = data.height / 2;
    const zOffset = data.length / 2;
    
    rampPlane.setAttribute('position', `${xOffset} ${yOffset} ${zOffset}`);
    rampPlane.setAttribute('rotation', `${-angle * (180 / Math.PI)} 0 0`);
    
    // Physics body
    rampPlane.setAttribute('ammo-body', `type: static`);
    rampPlane.setAttribute('ammo-shape', `type: box`);
    
    this.el.appendChild(rampPlane);
    
    // Add visual guide arrows
    this.addDirectionalIndicators(data, yOffset);
    
    // Side walls to keep objects on track (optional)
    this.addSideWalls(data, angle, hypotenuse);
  },

  addDirectionalIndicators: function (data, yOffset) {
    // Add subtle arrow indicators showing direction
    const arrow = document.createElement('a-cone');
    arrow.setAttribute('radius-bottom', '0.15');
    arrow.setAttribute('radius-top', '0');
    arrow.setAttribute('height', '0.3');
    arrow.setAttribute('position', `0 ${yOffset + 0.15} ${data.length * 0.3}`);
    arrow.setAttribute('rotation', '0 0 0');
    arrow.setAttribute('color', '#16A085');
    arrow.setAttribute('material', 'emissive: #16A085; emissiveIntensity: 0.3; opacity: 0.7; transparent: true');
    
    this.el.appendChild(arrow);
  },

  addSideWalls: function (data, angle, hypotenuse) {
    const wallHeight = 0.3;
    
    [-1, 1].forEach(side => {
      const wall = document.createElement('a-box');
      wall.setAttribute('width', 0.1);
      wall.setAttribute('depth', hypotenuse);
      wall.setAttribute('height', wallHeight);
      wall.setAttribute('position', `${side * (data.width / 2)} ${data.height / 2} ${data.length / 2}`);
      wall.setAttribute('rotation', `${-angle * (180 / Math.PI)} 0 0`);
      wall.setAttribute('color', data.color);
      wall.setAttribute('material', `roughness: 0.9; metalness: 0.1; opacity: 0.5; transparent: true`);
      wall.setAttribute('ammo-body', 'type: static');
      wall.setAttribute('ammo-shape', 'type: box');
      
      this.el.appendChild(wall);
    });
  }
});

// See-Saw / Lever Component - Balance demonstration
AFRAME.registerComponent('seesaw', {
  schema: {
    plankLength: { type: 'number', default: 4 },
    plankWidth: { type: 'number', default: 0.8 },
    plankThickness: { type: 'number', default: 0.15 },
    fulcrumHeight: { type: 'number', default: 0.5 },
    maxAngle: { type: 'number', default: 30 },
    color: { type: 'color', default: '#E67E22' }
  },

  init: function () {
    this.currentAngle = 0;
    this.angularVelocity = 0;
    this.lastTime = performance.now();
    this.objectsOnSeesaw = new Map();
    
    this.createSeesaw();
    this.setupPhysicsSimulation();
  },

  createSeesaw: function () {
    const data = this.data;
    
    // Fulcrum (pivot point)
    const fulcrum = document.createElement('a-cylinder');
    fulcrum.setAttribute('radius', '0.2');
    fulcrum.setAttribute('height', data.fulcrumHeight);
    fulcrum.setAttribute('position', `0 ${data.fulcrumHeight / 2} 0`);
    fulcrum.setAttribute('rotation', '0 0 90');
    fulcrum.setAttribute('color', '#34495E');
    fulcrum.setAttribute('material', 'roughness: 0.8; metalness: 0.3');
    fulcrum.setAttribute('ammo-body', 'type: static');
    fulcrum.setAttribute('ammo-shape', 'type: cylinder');
    fulcrum.setAttribute('shadow', 'cast: true; receive: true');
    
    this.el.appendChild(fulcrum);
    this.fulcrum = fulcrum;
    
    // Plank (the see-saw board)
    const plank = document.createElement('a-box');
    plank.setAttribute('width', data.plankLength);
    plank.setAttribute('height', data.plankThickness);
    plank.setAttribute('depth', data.plankWidth);
    plank.setAttribute('position', `0 ${data.fulcrumHeight + data.plankThickness / 2} 0`);
    plank.setAttribute('color', data.color);
    plank.setAttribute('material', 'roughness: 0.7; metalness: 0.2');
    plank.setAttribute('shadow', 'cast: true; receive: true');
    
    // Make plank kinematic (we'll control its rotation)
    plank.setAttribute('ammo-body', 'type: kinematic; mass: 2');
    plank.setAttribute('ammo-shape', 'type: box');
    
    this.el.appendChild(plank);
    this.plank = plank;
    
    // Balance indicators
    this.addBalanceIndicators(data);
  },

  addBalanceIndicators: function (data) {
    // Visual markers at each end
    [-1, 1].forEach(side => {
      const marker = document.createElement('a-sphere');
      marker.setAttribute('radius', '0.1');
      marker.setAttribute('position', `${side * (data.plankLength / 2 - 0.2)} ${data.fulcrumHeight} 0`);
      marker.setAttribute('color', side === -1 ? '#3498DB' : '#E74C3C');
      marker.setAttribute('material', 'emissive: ' + (side === -1 ? '#3498DB' : '#E74C3C') + '; emissiveIntensity: 0.5');
      
      this.el.appendChild(marker);
    });
  },

  setupPhysicsSimulation: function () {
    // Listen for collisions to track objects on the plank
    this.plank.addEventListener('collide', (evt) => {
      const otherEl = evt.detail.targetEl;
      if (otherEl && otherEl.hasAttribute('grabbable')) {
        this.objectsOnSeesaw.set(otherEl, {
          side: this.determineSide(otherEl),
          mass: this.getMass(otherEl)
        });
        
        // Clean up after objects leave
        setTimeout(() => {
          if (!this.isObjectOnPlank(otherEl)) {
            this.objectsOnSeesaw.delete(otherEl);
          }
        }, 500);
      }
    });
  },

  determineSide: function (obj) {
    if (!obj.object3D) return 0;
    const objPos = new THREE.Vector3();
    const plankPos = new THREE.Vector3();
    
    obj.object3D.getWorldPosition(objPos);
    this.plank.object3D.getWorldPosition(plankPos);
    
    return objPos.x - plankPos.x;
  },

  getMass: function (obj) {
    const ammoBody = obj.getAttribute('ammo-body');
    return ammoBody ? (ammoBody.mass || 1) : 1;
  },

  isObjectOnPlank: function (obj) {
    if (!obj.object3D || !this.plank.object3D) return false;
    
    const objPos = new THREE.Vector3();
    const plankPos = new THREE.Vector3();
    
    obj.object3D.getWorldPosition(objPos);
    this.plank.object3D.getWorldPosition(plankPos);
    
    const distance = objPos.distanceTo(plankPos);
    return distance < this.data.plankLength / 2 + 1;
  },

  tick: function (time, timeDelta) {
    if (!this.plank || !this.plank.object3D) return;
    
    // Calculate torque based on objects on the plank
    let totalTorque = 0;
    
    this.objectsOnSeesaw.forEach((data, obj) => {
      if (this.isObjectOnPlank(obj)) {
        const position = this.determineSide(obj);
        const torque = position * data.mass * 9.8; // Gravity acceleration
        totalTorque += torque;
      } else {
        this.objectsOnSeesaw.delete(obj);
      }
    });
    
    // Physics simulation
    const dt = Math.min(timeDelta / 1000, 0.1); // Cap for stability
    const inertia = 5; // Moment of inertia
    const damping = 0.95; // Angular damping
    const springiness = 0.1; // Restoring force
    
    // Calculate angular acceleration from torque
    const angularAcceleration = totalTorque / inertia;
    
    // Update angular velocity
    this.angularVelocity += angularAcceleration * dt;
    this.angularVelocity -= this.currentAngle * springiness; // Restoring force
    this.angularVelocity *= damping;
    
    // Update angle
    this.currentAngle += this.angularVelocity * dt;
    
    // Clamp angle
    const maxAngleRad = (this.data.maxAngle * Math.PI) / 180;
    this.currentAngle = Math.max(-maxAngleRad, Math.min(maxAngleRad, this.currentAngle));
    
    // Apply rotation to plank
    const currentRotation = this.plank.getAttribute('rotation');
    this.plank.setAttribute('rotation', {
      x: currentRotation.x,
      y: currentRotation.y,
      z: (this.currentAngle * 180) / Math.PI
    });
    
    // Audio feedback when tipping significantly
    if (Math.abs(this.currentAngle) > maxAngleRad * 0.8 && Math.abs(this.angularVelocity) > 0.5) {
      if (window.audioController && window.audioController.initialized) {
        // Could add special see-saw sound here
      }
    }
  }
});
