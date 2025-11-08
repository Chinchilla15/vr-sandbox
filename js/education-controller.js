/**
 * Controlador de Educación
 * Gestiona visualización de física, estaciones de aprendizaje y tutoriales
 */

class EducationController {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.player = null;
    
    this.currentStation = null;
    this.visitedStations = new Set();
    this.completedChallenges = new Set();
    this.tutorialStep = 0;
    this.tutorialComplete = false;
    
    this.visualizers = new Map();
    this.updateInterval = 100;
    this.lastUpdate = 0;
    
    this.stations = [];
    
    this.learningPanel = null;
    this.tutorialOverlay = null;
    
    this.init();
  }

  init() {
    const checkScene = setInterval(() => {
      this.scene = document.querySelector('a-scene');
      this.camera = document.querySelector('a-camera');
      this.player = document.querySelector('#player');
      
      if (this.scene && this.camera && this.scene.hasLoaded) {
        clearInterval(checkScene);
        console.log('🎓 Controlador Educativo: Inicializando...');
        
        this.setupUI();
        this.createLearningStations();
        this.attachPhysicsVisualizers();
        this.startTutorial();
        this.startUpdateLoop();
        
        console.log('🎓 Controlador Educativo: ¡Listo!');
      }
    }, 100);
  }

  attachPhysicsVisualizers() {
    const objects = document.querySelectorAll('[grabbable]');
    
    objects.forEach(obj => {
      this.createVisualizerFor(obj);
    });
    
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1 && node.hasAttribute('grabbable')) {
            this.createVisualizerFor(node);
          }
        });
      });
    });
    
    const container = document.getElementById('physics-objects');
    if (container) {
      observer.observe(container, { childList: true, subtree: true });
    }
  }

  createVisualizerFor(object) {
    if (this.visualizers.has(object)) return;
    
    const visualizer = {
      object: object,
      massLabel: null,
      velocityArrow: null,
      enabled: false
    };
    
    const massLabel = document.createElement('a-text');
    const ammoBody = object.getAttribute('ammo-body');
    const mass = ammoBody ? (ammoBody.mass || 1) : 1;
    
    massLabel.setAttribute('value', `${mass.toFixed(1)}kg`);
    massLabel.setAttribute('position', '0 0.8 0');
    massLabel.setAttribute('align', 'center');
    massLabel.setAttribute('color', '#ECF0F1');
    massLabel.setAttribute('width', '2');
    massLabel.setAttribute('opacity', '0');
    massLabel.setAttribute('side', 'double');
    massLabel.setAttribute('shader', 'flat');
    
    object.appendChild(massLabel);
    visualizer.massLabel = massLabel;
    
    const velocityArrow = document.createElement('a-entity');
    velocityArrow.setAttribute('visible', 'false');
    
    const arrowCone = document.createElement('a-cone');
    arrowCone.setAttribute('radius-bottom', '0.1');
    arrowCone.setAttribute('radius-top', '0');
    arrowCone.setAttribute('height', '0.3');
    arrowCone.setAttribute('color', '#F39C12');
    arrowCone.setAttribute('material', 'shader: flat; opacity: 0.8; transparent: true');
    
    const arrowLine = document.createElement('a-cylinder');
    arrowLine.setAttribute('radius', '0.03');
    arrowLine.setAttribute('height', '1');
    arrowLine.setAttribute('color', '#F39C12');
    arrowLine.setAttribute('material', 'shader: flat; opacity: 0.6; transparent: true');
    arrowLine.setAttribute('position', '0 -0.5 0');
    
    velocityArrow.appendChild(arrowCone);
    velocityArrow.appendChild(arrowLine);
    object.appendChild(velocityArrow);
    visualizer.velocityArrow = velocityArrow;
    
    this.visualizers.set(object, visualizer);
    
    object.addEventListener('grab', () => {
      visualizer.enabled = true;
      this.fadeInLabel(massLabel);
    });
  }

  fadeInLabel(label) {
    if (!label) return;
    label.setAttribute('animation', {
      property: 'opacity',
      to: '0.9',
      dur: 500,
      easing: 'easeInOutQuad'
    });
  }

  updatePhysicsVisualizations() {
    this.visualizers.forEach((viz, object) => {
      if (!viz.enabled || !object.body) return;
      
      const vel = object.body.getLinearVelocity();
      const speed = Math.sqrt(vel.x() ** 2 + vel.y() ** 2 + vel.z() ** 2);
      
      if (speed > 0.5) {
        const velocityArrow = viz.velocityArrow;
        velocityArrow.setAttribute('visible', 'true');
        
        const arrowHeight = Math.min(speed * 0.3, 2);
        velocityArrow.setAttribute('position', `0 ${arrowHeight / 2 + 0.5} 0`);
        
        const angle = Math.atan2(vel.x(), vel.z()) * (180 / Math.PI);
        velocityArrow.setAttribute('rotation', `0 ${angle} 0`);
        
        const arrowLine = velocityArrow.querySelector('a-cylinder');
        if (arrowLine) {
          arrowLine.setAttribute('height', arrowHeight);
          arrowLine.setAttribute('position', `0 ${-arrowHeight / 2} 0`);
        }
      } else {
        viz.velocityArrow.setAttribute('visible', 'false');
      }
    });
  }

  createLearningStations() {
    this.createGravityStation();
    this.createFrictionStation();
    this.enhanceMomentumStation();
    
    console.log(`🎓 ${this.stations.length} estaciones de aprendizaje creadas`);
  }

  createGravityStation() {
    const station = {
      id: 'gravity',
      name: 'Masa y Gravedad',
      position: { x: -8, y: 0, z: -8 },
      concept: 'Todos los objetos caen a la misma velocidad sin importar su masa',
      challenge: 'Suelta las 3 esferas simultáneamente',
      completed: false
    };
    
    const marker = document.createElement('a-entity');
    marker.setAttribute('position', `${station.position.x} 0.01 ${station.position.z}`);
    
    const platform = document.createElement('a-cylinder');
    platform.setAttribute('radius', '3');
    platform.setAttribute('height', '0.05');
    platform.setAttribute('color', '#16A085');
    platform.setAttribute('material', 'emissive: #16A085; emissiveIntensity: 0.3; opacity: 0.7; transparent: true');
    marker.appendChild(platform);
    
    const title = document.createElement('a-text');
    title.setAttribute('value', station.name);
    title.setAttribute('position', '0 2.5 0');
    title.setAttribute('align', 'center');
    title.setAttribute('color', '#16A085');
    title.setAttribute('width', '6');
    title.setAttribute('shader', 'flat');
    title.setAttribute('side', 'double');
    marker.appendChild(title);
    
    const dropPlatform = document.createElement('a-box');
    dropPlatform.setAttribute('position', '0 3 0');
    dropPlatform.setAttribute('width', '4');
    dropPlatform.setAttribute('height', '0.2');
    dropPlatform.setAttribute('depth', '2');
    dropPlatform.setAttribute('color', '#34495E');
    dropPlatform.setAttribute('ammo-body', 'type: static');
    dropPlatform.setAttribute('ammo-shape', 'type: box');
    marker.appendChild(dropPlatform);
    
    const masses = [0.5, 2, 5];
    const colors = ['#3498DB', '#F39C12', '#E74C3C'];
    
    masses.forEach((mass, i) => {
      const sphere = document.createElement('a-sphere');
      sphere.setAttribute('position', `${-1.5 + i * 1.5} 3.7 0`);
      sphere.setAttribute('radius', '0.4');
      sphere.setAttribute('color', colors[i]);
      sphere.setAttribute('ammo-body', `type: dynamic; mass: ${mass}; emitCollisionEvents: true`);
      sphere.setAttribute('ammo-shape', 'type: sphere');
      sphere.setAttribute('grabbable', '');
      sphere.classList.add('physics-object');
      sphere.classList.add('station-object');
      sphere.setAttribute('material', `roughness: 0.6; metalness: 0.2`);
      sphere.setAttribute('shadow', 'cast: true; receive: true');
      marker.appendChild(sphere);
    });
    
    this.scene.appendChild(marker);
    station.marker = marker;
    this.stations.push(station);
  }

  createFrictionStation() {
    const station = {
      id: 'friction',
      name: 'Fuerzas de Fricción',
      position: { x: -8, y: 0, z: 0 },
      concept: 'La fricción se opone al movimiento - mayor fricción = movimiento más lento',
      challenge: 'Desliza un objeto por cada rampa',
      completed: false
    };
    
    const marker = document.createElement('a-entity');
    marker.setAttribute('position', `${station.position.x} 0 ${station.position.z}`);
    
    const platform = document.createElement('a-cylinder');
    platform.setAttribute('radius', '3');
    platform.setAttribute('height', '0.05');
    platform.setAttribute('color', '#E67E22');
    platform.setAttribute('material', 'emissive: #E67E22; emissiveIntensity: 0.3; opacity: 0.7; transparent: true');
    marker.appendChild(platform);
    
    const title = document.createElement('a-text');
    title.setAttribute('value', station.name);
    title.setAttribute('position', '0 2.5 0');
    title.setAttribute('align', 'center');
    title.setAttribute('color', '#E67E22');
    title.setAttribute('width', '6');
    title.setAttribute('shader', 'flat');
    title.setAttribute('side', 'double');
    marker.appendChild(title);
    
    const frictions = [0.1, 0.5, 0.9];
    const colors = ['#3498DB', '#F39C12', '#E74C3C'];
    const labels = ['Fricción Baja', 'Fricción Media', 'Fricción Alta'];
    
    frictions.forEach((friction, i) => {
      const rampContainer = document.createElement('a-entity');
      rampContainer.setAttribute('position', `${-2 + i * 2} 0 0`);
      
      const ramp = document.createElement('a-box');
      ramp.setAttribute('position', '0 0.5 1');
      ramp.setAttribute('rotation', '-15 0 0');
      ramp.setAttribute('width', '1.5');
      ramp.setAttribute('height', '0.1');
      ramp.setAttribute('depth', '2.5');
      ramp.setAttribute('color', colors[i]);
      ramp.setAttribute('ammo-body', `type: static`);
      ramp.setAttribute('ammo-shape', `type: box`);
      ramp.setAttribute('material', `roughness: ${friction}; metalness: 0.1`);
      ramp.setAttribute('shadow', 'cast: true; receive: true');
      rampContainer.appendChild(ramp);
      
      const label = document.createElement('a-text');
      label.setAttribute('value', `${labels[i]}\n${friction}`);
      label.setAttribute('position', '0 1.5 0');
      label.setAttribute('align', 'center');
      label.setAttribute('color', colors[i]);
      label.setAttribute('width', '2');
      label.setAttribute('shader', 'flat');
      label.setAttribute('side', 'double');
      rampContainer.appendChild(label);
      
      marker.appendChild(rampContainer);
    });
    
    this.scene.appendChild(marker);
    station.marker = marker;
    this.stations.push(station);
  }

  enhanceMomentumStation() {
    const station = {
      id: 'momentum',
      name: 'Torque y Balance',
      position: { x: 6, y: 0, z: -6 },
      concept: 'Torque = Fuerza × Distancia. Balance cuando los torques son iguales.',
      challenge: 'Mantén el balancín equilibrado (ángulo < 5°) por 3 segundos',
      completed: false
    };
    
    const seesaw = this.scene.querySelector('[seesaw]');
    if (!seesaw) {
      console.warn('Balancín no encontrado para estación de momentum');
      return;
    }
    
    const platform = document.createElement('a-cylinder');
    platform.setAttribute('radius', '3');
    platform.setAttribute('height', '0.05');
    platform.setAttribute('position', '0 0.01 0');
    platform.setAttribute('color', '#9B59B6');
    platform.setAttribute('material', 'emissive: #9B59B6; emissiveIntensity: 0.3; opacity: 0.7; transparent: true');
    seesaw.appendChild(platform);
    
    const title = document.createElement('a-text');
    title.setAttribute('value', station.name);
    title.setAttribute('position', '0 2.5 0');
    title.setAttribute('align', 'center');
    title.setAttribute('color', '#9B59B6');
    title.setAttribute('width', '6');
    title.setAttribute('shader', 'flat');
    title.setAttribute('side', 'double');
    seesaw.appendChild(title);
    
    station.marker = seesaw;
    this.stations.push(station);
  }

  checkStationProximity() {
    if (!this.player) return;
    
    const playerPos = this.player.getAttribute('position');
    let closestStation = null;
    let closestDistance = Infinity;
    
    this.stations.forEach(station => {
      const dx = playerPos.x - station.position.x;
      const dz = playerPos.z - station.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      if (distance < closestDistance && distance < 5) {
        closestDistance = distance;
        closestStation = station;
      }
    });
    
    if (closestStation !== this.currentStation) {
      this.currentStation = closestStation;
      this.updateLearningPanel();
      
      if (closestStation && !this.visitedStations.has(closestStation.id)) {
        this.visitedStations.add(closestStation.id);
        console.log(`🎓 Descubierto: ${closestStation.name}`);
      }
    }
  }

  setupUI() {
    this.learningPanel = document.createElement('div');
    this.learningPanel.id = 'learning-panel';
    this.learningPanel.className = 'learning-panel';
    this.learningPanel.innerHTML = `
      <div class="panel-header">
        <span class="panel-icon">🔬</span>
        <h3 class="panel-title">Laboratorio de Física</h3>
      </div>
      <div class="panel-content">
        <p class="concept-text">Explora el entorno para descubrir conceptos de física</p>
        <div class="challenge-box" style="display: none;">
          <strong>Desafío:</strong>
          <p class="challenge-text"></p>
        </div>
        <div class="physics-data" style="display: none;">
          <div class="data-item">
            <span class="data-label">Velocidad:</span>
            <span class="data-value" id="velocity-value">0 m/s</span>
          </div>
          <div class="data-item">
            <span class="data-label">Masa:</span>
            <span class="data-value" id="mass-value">-- kg</span>
          </div>
        </div>
      </div>
      <div class="panel-footer">
        <span class="progress-text">Estaciones: <span id="station-progress">0/${this.stations.length}</span></span>
      </div>
    `;
    
    document.body.appendChild(this.learningPanel);
  }

  updateLearningPanel() {
    if (!this.learningPanel) return;
    
    const conceptText = this.learningPanel.querySelector('.concept-text');
    const challengeBox = this.learningPanel.querySelector('.challenge-box');
    const challengeText = this.learningPanel.querySelector('.challenge-text');
    
    if (this.currentStation) {
      conceptText.textContent = this.currentStation.concept;
      challengeBox.style.display = 'block';
      challengeText.textContent = this.currentStation.challenge;
      
      this.learningPanel.style.opacity = '1';
      this.learningPanel.style.transform = 'translateX(0)';
    } else {
      conceptText.textContent = 'Explora el entorno para descubrir conceptos de física';
      challengeBox.style.display = 'none';
      
      this.learningPanel.style.opacity = '0.8';
    }
    
    const progressText = this.learningPanel.querySelector('#station-progress');
    if (progressText) {
      progressText.textContent = `${this.visitedStations.size}/${this.stations.length}`;
    }
  }

  startTutorial() {
    const tutorialDone = localStorage.getItem('vr-physics-tutorial-complete');
    if (tutorialDone) {
      this.tutorialComplete = true;
      return;
    }
    
    this.showTutorialHint('👋 ¡Bienvenido! Haz clic en objetos coloridos para agarrarlos', 5000);
    
    setTimeout(() => {
      this.showTutorialHint('💡 Busca plataformas brillantes - marcan estaciones de aprendizaje', 5000);
    }, 8000);
    
    setTimeout(() => {
      localStorage.setItem('vr-physics-tutorial-complete', 'true');
      this.tutorialComplete = true;
    }, 15000);
  }

  showTutorialHint(message, duration = 3000) {
    const hint = document.createElement('div');
    hint.className = 'tutorial-hint';
    hint.textContent = message;
    document.body.appendChild(hint);
    
    setTimeout(() => hint.style.opacity = '1', 100);
    
    setTimeout(() => {
      hint.style.opacity = '0';
      setTimeout(() => hint.remove(), 500);
    }, duration);
  }

  startUpdateLoop() {
    const update = () => {
      const now = performance.now();
      
      if (now - this.lastUpdate > this.updateInterval) {
        this.updatePhysicsVisualizations();
        this.checkStationProximity();
        this.lastUpdate = now;
      }
      
      requestAnimationFrame(update);
    };
    
    update();
  }
}

const educationController = new EducationController();
window.educationController = educationController;
