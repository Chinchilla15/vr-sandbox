
class AudioController {
  constructor() {
    this.audioContext = null;
    this.masterGain = null;
    this.initialized = false;
    this.lastCollisionTime = 0;
    this.collisionCooldown = 50;
    
    this.settings = {
      masterVolume: 0.4,
      collisionVolume: 0.3,
      minCollisionVelocity: 1.2,
      interactionVolume: 0.2
    };
  }

  async init() {
    if (this.initialized) return;
    
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.settings.masterVolume;
      this.masterGain.connect(this.audioContext.destination);
      
      this.setupCollisionDetection();
      this.initialized = true;
    } catch (error) {
      console.warn('Audio error:', error);
    }
  }

  setupCollisionDetection() {
    const checkScene = setInterval(() => {
      const scene = document.querySelector('a-scene');
      if (scene && scene.hasLoaded) {
        clearInterval(checkScene);
        
        // Listen to all ammo-body objects
        const objects = document.querySelectorAll('[ammo-body]');
        objects.forEach(obj => {
          obj.addEventListener('collide', (e) => this.handleCollision(e));
        });
        
        // Use MutationObserver to handle dynamically added objects
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === 1 && node.hasAttribute('ammo-body')) {
                node.addEventListener('collide', (e) => this.handleCollision(e));
              }
            });
          });
        });
        
        const container = document.getElementById('physics-objects');
        if (container) {
          observer.observe(container, { childList: true, subtree: true });
        }
      }
    }, 100);
  }

  handleCollision(event) {
    if (!this.initialized) return;
    
    const now = Date.now();
    if (now - this.lastCollisionTime < this.collisionCooldown) return;
    
    const detail = event.detail;
    if (!detail.body) return;
    
    const velocity = detail.body.velocity;
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);
    
    if (speed < this.settings.minCollisionVelocity) return;
    
    const mass = detail.body.mass || 1;
    const position = event.target.object3D.position;
    
    this.playImpact(speed, mass, position);
    this.lastCollisionTime = now;
  }

  playImpact(speed, mass, position) {
    const frequency = Math.max(150, 600 - (mass * 80));
    const volume = Math.min(speed * 0.04, this.settings.collisionVolume);
    const duration = 0.08 + (mass * 0.01);
    
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();
    
    osc.type = 'sine';
    osc.frequency.value = frequency;
    
    filter.type = 'lowpass';
    filter.frequency.value = frequency * 2;
    filter.Q.value = 1;
    
    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + duration);
  }

  playGrab() {
    if (!this.initialized) return;
    
    const freq = 400;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.settings.interactionVolume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playRelease(velocity) {
    if (!this.initialized) return;
    
    const freq = 500 + (velocity * 20);
    const volume = Math.min(velocity * 0.02, this.settings.interactionVolume);
    
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + 0.08);
  }
}

const audioController = new AudioController();
window.audioController = audioController;

document.addEventListener('click', () => {
  if (!audioController.initialized) {
    audioController.init();
  }
}, { once: true });
