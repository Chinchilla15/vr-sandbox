/**
 * Station Marker Component
 * 
 * Creates visually distinct markers for learning stations with:
 * - Glowing circular platforms
 * - Animated pulsing effects
 * - Floating station name text
 * - Color-coded by physics concept
 */

AFRAME.registerComponent('station-marker', {
  schema: {
    stationName: { type: 'string', default: 'Station' },
    color: { type: 'color', default: '#3498DB' },
    radius: { type: 'number', default: 1.5 },
    pulseSpeed: { type: 'number', default: 2 },
    pulseIntensity: { type: 'number', default: 0.3 }
  },

  init: function() {
    this.createPlatform();
    this.createGlow();
    this.createFloatingText();
    this.createIcon();
    
    this.time = 0;
    this.baseIntensity = 0.4;
  },

  createPlatform: function() {
    // Main platform (slightly raised from ground)
    this.platform = document.createElement('a-circle');
    this.platform.setAttribute('position', '0 0.02 0');
    this.platform.setAttribute('rotation', '-90 0 0');
    this.platform.setAttribute('radius', this.data.radius);
    this.platform.setAttribute('color', this.data.color);
    this.platform.setAttribute('material', {
      emissive: this.data.color,
      emissiveIntensity: this.baseIntensity,
      opacity: 0.7,
      transparent: true,
      shader: 'flat'
    });
    this.platform.setAttribute('shadow', 'receive: false; cast: false');
    
    this.el.appendChild(this.platform);
  },

  createGlow: function() {
    // Outer glow ring
    this.glowRing = document.createElement('a-ring');
    this.glowRing.setAttribute('position', '0 0.03 0');
    this.glowRing.setAttribute('rotation', '-90 0 0');
    this.glowRing.setAttribute('radius-inner', this.data.radius);
    this.glowRing.setAttribute('radius-outer', this.data.radius + 0.3);
    this.glowRing.setAttribute('color', this.data.color);
    this.glowRing.setAttribute('material', {
      emissive: this.data.color,
      emissiveIntensity: 0.6,
      opacity: 0.5,
      transparent: true,
      shader: 'flat'
    });
    this.glowRing.setAttribute('shadow', 'receive: false; cast: false');
    
    this.el.appendChild(this.glowRing);
    
    // Point light for ambient glow
    this.light = document.createElement('a-light');
    this.light.setAttribute('type', 'point');
    this.light.setAttribute('color', this.data.color);
    this.light.setAttribute('intensity', 0.5);
    this.light.setAttribute('distance', this.data.radius * 3);
    this.light.setAttribute('position', `0 1 0`);
    this.light.setAttribute('decay', 2);
    
    this.el.appendChild(this.light);
  },

  createFloatingText: function() {
    // Station name text (floating above platform)
    this.textEntity = document.createElement('a-text');
    this.textEntity.setAttribute('value', this.data.stationName.toUpperCase());
    this.textEntity.setAttribute('position', '0 1.8 0');
    this.textEntity.setAttribute('align', 'center');
    this.textEntity.setAttribute('color', '#FFFFFF');
    this.textEntity.setAttribute('width', 4);
    this.textEntity.setAttribute('font', 'roboto');
    this.textEntity.setAttribute('shader', 'msdf');
    this.textEntity.setAttribute('material', {
      emissive: '#FFFFFF',
      emissiveIntensity: 0.5
    });
    
    // Make text always face the camera (wait for player to be ready)
    this.el.sceneEl.addEventListener('loaded', () => {
      const player = document.querySelector('#player');
      if (player && this.textEntity) {
        this.textEntity.setAttribute('look-at', '#player');
      }
    });
    
    this.el.appendChild(this.textEntity);
  },

  createIcon: function() {
    // Icon base (floating disc)
    this.iconBase = document.createElement('a-circle');
    this.iconBase.setAttribute('position', '0 1.2 0');
    this.iconBase.setAttribute('radius', 0.4);
    this.iconBase.setAttribute('color', this.data.color);
    this.iconBase.setAttribute('material', {
      emissive: this.data.color,
      emissiveIntensity: 0.6,
      opacity: 0.9,
      transparent: true,
      shader: 'flat'
    });
    
    // Wait for player to be ready before adding look-at
    this.el.sceneEl.addEventListener('loaded', () => {
      const player = document.querySelector('#player');
      if (player && this.iconBase) {
        this.iconBase.setAttribute('look-at', '#player');
      }
    });
    
    this.el.appendChild(this.iconBase);
    
    // Icon symbol (simplified shape based on station type)
    this.iconSymbol = document.createElement('a-entity');
    this.iconSymbol.setAttribute('position', '0 1.21 0');
    
    const stationName = this.data.stationName.toLowerCase();
    
    if (stationName.includes('gravity')) {
      // Downward arrow for gravity
      const arrow = document.createElement('a-cone');
      arrow.setAttribute('radius-bottom', 0.15);
      arrow.setAttribute('radius-top', 0);
      arrow.setAttribute('height', 0.3);
      arrow.setAttribute('rotation', '0 0 0');
      arrow.setAttribute('color', '#FFFFFF');
      arrow.setAttribute('material', 'shader: flat');
      this.iconSymbol.appendChild(arrow);
    } else if (stationName.includes('friction')) {
      // Slanted lines for friction
      for (let i = 0; i < 3; i++) {
        const line = document.createElement('a-box');
        line.setAttribute('width', 0.05);
        line.setAttribute('height', 0.25);
        line.setAttribute('depth', 0.05);
        line.setAttribute('position', `${(i - 1) * 0.15} 0 0`);
        line.setAttribute('rotation', '0 0 -30');
        line.setAttribute('color', '#FFFFFF');
        line.setAttribute('material', 'shader: flat');
        this.iconSymbol.appendChild(line);
      }
    } else if (stationName.includes('momentum')) {
      // Balance scale for momentum
      const beam = document.createElement('a-box');
      beam.setAttribute('width', 0.4);
      beam.setAttribute('height', 0.05);
      beam.setAttribute('depth', 0.05);
      beam.setAttribute('color', '#FFFFFF');
      beam.setAttribute('material', 'shader: flat');
      this.iconSymbol.appendChild(beam);
      
      const pivot = document.createElement('a-cone');
      pivot.setAttribute('radius-bottom', 0.08);
      pivot.setAttribute('radius-top', 0);
      pivot.setAttribute('height', 0.15);
      pivot.setAttribute('position', '0 -0.1 0');
      pivot.setAttribute('rotation', '0 0 0');
      pivot.setAttribute('color', '#FFFFFF');
      pivot.setAttribute('material', 'shader: flat');
      this.iconSymbol.appendChild(pivot);
    }
    
    // Wait for player to be ready before adding look-at
    this.el.sceneEl.addEventListener('loaded', () => {
      const player = document.querySelector('#player');
      if (player && this.iconSymbol) {
        this.iconSymbol.setAttribute('look-at', '#player');
      }
    });
    
    this.el.appendChild(this.iconSymbol);
  },

  tick: function(time, deltaTime) {
    this.time += deltaTime * 0.001 * this.data.pulseSpeed;
    
    // Pulsing animation using sine wave
    const pulse = Math.sin(this.time) * this.data.pulseIntensity;
    const intensity = this.baseIntensity + pulse;
    
    // Update platform emissive intensity
    if (this.platform) {
      this.platform.setAttribute('material', 'emissiveIntensity', intensity);
    }
    
    // Update glow ring opacity
    if (this.glowRing) {
      const glowOpacity = 0.3 + pulse;
      this.glowRing.setAttribute('material', 'opacity', glowOpacity);
    }
    
    // Subtle floating animation for text and icon
    const float = Math.sin(this.time * 0.5) * 0.05;
    
    if (this.textEntity) {
      const baseY = 1.8;
      this.textEntity.object3D.position.y = baseY + float;
    }
    
    if (this.iconBase && this.iconSymbol) {
      const iconBaseY = 1.2;
      this.iconBase.object3D.position.y = iconBaseY + float;
      this.iconSymbol.object3D.position.y = iconBaseY + float + 0.01;
    }
  }
});
