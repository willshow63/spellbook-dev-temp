<script>
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import * as THREE from 'three';
  import * as CANNON from 'cannon-es';
  import { diceAssetManager, DICE_TYPES } from '$lib/diceAssetManager.js';
  import { diceSettings, getNumberColor, getRandomColor, DICE_COLORS } from '$lib/stores/diceSettings.js';
  
  export let diceToRoll = [];
  export let visible = false;
  export let modifier = 0;
  export let advantageMode = null; // 'advantage', 'disadvantage', or null
  
  const dispatch = createEventDispatcher();
  
  let container;
  let scene, camera, renderer;
  let world;
  let dice = [];
  let animationId;
  let isRolling = false;
  let hasSettled = false;
  let settleCheckInterval;
  let forceSettleTimeout;
  let audioContext;
  let finalTotal = 0;
  let isLoading = true;
  let loadError = null;
  let lastTime = 0;
  const fixedTimeStep = 1/60;
  let accumulator = 0;
  
  // Store individual dice results for display
  let diceResults = [];
  
  // For advantage/disadvantage display
  let advDisResult = null; // { kept: number, discarded: number, mode: string }
  
  // Fireworks state
  let showFireworks = false;
  let fireworksCanvas;
  let fireworksCtx;
  let fireworksAnimationId;
  let particles = [];
  let fireworks = [];

  // Runtime bounds for keeping dice inside the visible play area
  let bounds = { maxX: 15, maxZ: 10 };
  
  // Wall body references (so we can update positions on resize)
  let leftWall, rightWall, frontWall, backWall;
  
  // Current settings (reactive)
  let currentDiceSet = 'wood';
  let currentAlbedoColor = '#FFFFFF';
  let currentNumberColor = '#000000';
  let currentRainbowMode = false;

  // Rainbow color assignments for current roll
  let rainbowColorMap = new Map(); // Maps die type to assigned color (for multi-type rolls)

  // Subscribe to settings
  const unsubscribe = diceSettings.subscribe(settings => {
    currentDiceSet = settings.diceSet;
    currentAlbedoColor = settings.albedoColor;
    currentNumberColor = getNumberColor(settings.diceSet, settings.albedoColor);
    currentRainbowMode = settings.rainbowMode;
  });
  
  // Face value mappings for each die type
  const FACE_VALUES = {
    d4: [4, 1, 2, 3],
    d6: [4, 5, 3, 2, 6, 1],
    d8: [3, 7, 2, 6, 8, 4, 5, 1],
    d10: [2, 6, 4, 8, 7, 5, 0, 3, 9, 1],
    d12: [7, 8, 10, 11, 5, 12, 9, 3, 6, 2, 4, 1],
    d20: [11, 4, 13, 5, 18, 14, 9, 1, 15, 2, 6, 19, 7, 12, 20, 16, 3, 17, 10, 8]
  };
  
  // Per-die-type scale multipliers
  const DICE_SCALE_MULTIPLIERS = {
    d4: 1.0,
    d6: 0.6,
    d8: 1.0,
    d10: 1.0,
    d12: 1.0,
    d20: 1.0
  };
  
  // Get target size based on screen width (50% smaller on mobile)
  function getTargetSize() {
    const isMobile = window.innerWidth <= 640;
    return isMobile ? 1.25 : 2.5;
  }
  
  function initAudio() {
    if (!audioContext) {
      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        // Start loading sounds immediately
        loadDiceSounds();
      } catch(e) {}
    }
  }
  
  // Preload sounds - called early to have them ready
  function preloadSounds() {
    // Create audio context on user interaction (browser policy)
    if (!audioContext) {
      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
      } catch(e) {
        return;
      }
    }
    // Resume if suspended (browser autoplay policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    // Start loading if not already
    if (!soundsLoaded) {
      loadDiceSounds();
    }
  }
  
  // Sound buffers organized by type
  let diceHitSounds = {
    plastic: [],
    wood: [],
    metal: []
  };
  let surfaceSounds = {
    felt: [],
    wood_table: [],
    wood_tray: [],
    metal: []
  };
  let soundsLoaded = false;
  let soundLoadingPromise = null;
  
  async function loadDiceSounds() {
    if (soundsLoaded || !audioContext) return;
    if (soundLoadingPromise) return soundLoadingPromise;
    
    soundLoadingPromise = (async () => {
      const loadSound = async (url) => {
        try {
          const response = await fetch(url);
          const arrayBuffer = await response.arrayBuffer();
          return await audioContext.decodeAudioData(arrayBuffer);
        } catch (e) {
          return null;
        }
      };
      
      // Load dice hit sounds
      const loadDiceHits = async (type, count) => {
        const promises = [];
        for (let i = 1; i <= count; i++) {
          promises.push(loadSound(`/sounds/dicehit_${type}${i}.mp3`));
        }
        return (await Promise.all(promises)).filter(s => s !== null);
      };
      
      // Load surface sounds
      const loadSurfaces = async (type, count) => {
        const promises = [];
        for (let i = 1; i <= count; i++) {
          promises.push(loadSound(`/sounds/surface_${type}${i}.mp3`));
        }
        return (await Promise.all(promises)).filter(s => s !== null);
      };
      
      // Load all sounds in parallel
      const [plastic, wood, metal, felt, woodTable, woodTray, metalSurface] = await Promise.all([
        loadDiceHits('plastic', 15),
        loadDiceHits('wood', 12),
        loadDiceHits('metal', 12),
        loadSurfaces('felt', 7),
        loadSurfaces('wood_table', 7),
        loadSurfaces('wood_tray', 7),
        loadSurfaces('metal', 9)
      ]);
      
      diceHitSounds = { plastic, wood, metal };
      surfaceSounds = { felt, wood_table: woodTable, wood_tray: woodTray, metal: metalSurface };
      
      const totalLoaded = plastic.length + wood.length + metal.length + 
                          felt.length + woodTable.length + woodTray.length + metalSurface.length;
      soundsLoaded = totalLoaded > 0;
      
      if (soundsLoaded) {
        console.log(`Loaded dice sounds: ${plastic.length} plastic, ${wood.length} wood, ${metal.length} metal hits`);
        console.log(`Loaded surface sounds: ${felt.length} felt, ${woodTable.length} wood table, ${woodTray.length} wood tray, ${metalSurface.length} metal`);
      }
    })();
    
    return soundLoadingPromise;
  }
  
  // Sound settings - simplified with surface selection
  let soundEnabled = true;
  let soundVolume = 0.7;          // Master volume (0-1)
  let soundSurface = 'felt';      // 'felt' or 'wood'
  let showSoundPanel = false;
  
  let lastSoundTime = 0;
  const soundThrottle = 30;       // Fixed throttle between sounds
  
  // Get dice hit sounds based on current dice set (always matches dice type)
  function getDiceHitSounds() {
    if (currentDiceSet === 'wood') return diceHitSounds.wood;
    if (currentDiceSet === 'metallic') return diceHitSounds.metal;
    return diceHitSounds.plastic; // resin uses plastic sounds
  }
  
  // Surface sounds based on user selection
  function getSurfaceSounds() {
    if (soundSurface === 'wood') {
      // Combine wood_table and wood_tray for variety
      return [...surfaceSounds.wood_table, ...surfaceSounds.wood_tray];
    }
    if (soundSurface === 'testing') {
      // Combine all surface sounds for testing
      return [...surfaceSounds.felt, ...surfaceSounds.wood_table, ...surfaceSounds.wood_tray];
    }
    return surfaceSounds.felt;
  }
  
  function playDiceSound(velocity, type = 'floor') {
    if (!audioContext || !soundEnabled || !soundsLoaded) return;
    
    const now = Date.now();
    if (now - lastSoundTime < soundThrottle) return;
    lastSoundTime = now;
    
    // Surface sounds at 20% of master volume, dice hits at 50%
    const volumeMultiplier = (type === 'floor' || type === 'wall') ? 0.2 : 0.5;
    const baseVolume = Math.min(velocity / 8, 1.0) * soundVolume * volumeMultiplier;
    if (baseVolume < 0.02) return;
    
    try {
      let soundArray;
      if (type === 'floor' || type === 'wall') {
        soundArray = getSurfaceSounds();
        if (soundArray.length === 0) soundArray = getDiceHitSounds();
      } else {
        soundArray = getDiceHitSounds();
      }
      
      if (soundArray.length === 0) return;
      
      const buffer = soundArray[Math.floor(Math.random() * soundArray.length)];
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      
      // Slight pitch variation for natural sound
      source.playbackRate.value = 0.95 + Math.random() * 0.1;
      
      // Simple gain node
      const gainNode = audioContext.createGain();
      gainNode.gain.value = baseVolume;
      
      source.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      source.start();
    } catch(e) {
      console.error('Sound error:', e);
    }
  }
  
  function getTotalSoundsLoaded() {
    return diceHitSounds.plastic.length + diceHitSounds.wood.length + diceHitSounds.metal.length +
           surfaceSounds.felt.length + surfaceSounds.wood_table.length + 
           surfaceSounds.wood_tray.length + surfaceSounds.metal.length;
  }
  
  // Fireworks system
  function initFireworks() {
    if (!fireworksCanvas) return;
    
    fireworksCanvas.width = window.innerWidth;
    fireworksCanvas.height = window.innerHeight;
    fireworksCtx = fireworksCanvas.getContext('2d');
    
    fireworksCtx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
    particles = [];
    fireworks = [];
    showFireworks = true;
    
    for (let i = 0; i < 5; i++) {
      setTimeout(() => launchFirework(), i * 200);
    }
    
    const launchInterval = setInterval(() => {
      if (!showFireworks) {
        clearInterval(launchInterval);
        return;
      }
      launchFirework();
    }, 400);
    
    setTimeout(() => {
      showFireworks = false;
      if (fireworksAnimationId) {
        cancelAnimationFrame(fireworksAnimationId);
        fireworksAnimationId = null;
      }
      clearInterval(launchInterval);
    }, 3000);
    
    animateFireworks();
  }
  
  function launchFirework() {
    if (!showFireworks || !fireworksCanvas) return;
    
    const x = Math.random() * fireworksCanvas.width;
    const targetY = fireworksCanvas.height * 0.2 + Math.random() * fireworksCanvas.height * 0.3;
    
    fireworks.push({
      x: x,
      y: fireworksCanvas.height,
      targetY: targetY,
      velocity: 12 + Math.random() * 4,
      color: `hsl(${Math.random() * 360}, 100%, 50%)`,
      trail: []
    });
  }
  
  function createExplosion(x, y, color) {
    const particleCount = 80 + Math.floor(Math.random() * 40);
    const hue = parseInt(color.match(/hsl\((\d+)/)?.[1] || Math.random() * 360);
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.2;
      const velocity = 2 + Math.random() * 6;
      const brightness = 50 + Math.random() * 30;
      
      particles.push({
        x: x, y: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 1,
        decay: 0.015 + Math.random() * 0.01,
        color: `hsl(${hue + Math.random() * 30 - 15}, 100%, ${brightness}%)`,
        size: 2 + Math.random() * 2
      });
    }
    
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 1 + Math.random() * 3;
      particles.push({
        x: x, y: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        color: '#FFFFFF',
        size: 1 + Math.random()
      });
    }
    
    if (audioContext) {
      try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.frequency.setValueAtTime(200 + Math.random() * 100, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
      } catch(e) {}
    }
  }
  
  function animateFireworks() {
    if (!showFireworks || !fireworksCtx || !fireworksCanvas) return;
    
    fireworksAnimationId = requestAnimationFrame(animateFireworks);
    
    const width = fireworksCanvas.width;
    const height = fireworksCanvas.height;
    
    fireworksCtx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    fireworksCtx.fillRect(0, 0, width, height);
    
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.trail.push({ x: fw.x, y: fw.y });
      if (fw.trail.length > 10) fw.trail.shift();
      
      fireworksCtx.beginPath();
      fireworksCtx.strokeStyle = fw.color;
      fireworksCtx.lineWidth = 2;
      for (let j = 0; j < fw.trail.length; j++) {
        const point = fw.trail[j];
        fireworksCtx.globalAlpha = (j / fw.trail.length) * 0.5;
        if (j === 0) fireworksCtx.moveTo(point.x, point.y);
        else fireworksCtx.lineTo(point.x, point.y);
      }
      fireworksCtx.stroke();
      fireworksCtx.globalAlpha = 1;
      
      fireworksCtx.beginPath();
      fireworksCtx.arc(fw.x, fw.y, 3, 0, Math.PI * 2);
      fireworksCtx.fillStyle = '#FFFFFF';
      fireworksCtx.fill();
      
      fw.y -= fw.velocity;
      fw.x += (Math.random() - 0.5) * 0.5;
      fw.velocity *= 0.98;
      
      if (fw.y <= fw.targetY) {
        createExplosion(fw.x, fw.y, fw.color);
        fireworks.splice(i, 1);
      }
    }
    
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.vx *= 0.99;
      p.vy *= 0.99;
      p.life -= p.decay;
      
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      
      fireworksCtx.beginPath();
      fireworksCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      fireworksCtx.fillStyle = p.color;
      fireworksCtx.globalAlpha = p.life;
      fireworksCtx.fill();
      fireworksCtx.globalAlpha = 1;
    }
  }
  
  function createConvexPolyhedron(geometry) {
    let geo = geometry.clone();
    if (geo.index) geo = geo.toNonIndexed();
    
    const position = geo.attributes.position;
    const vertexMap = new Map();
    const uniqueVertices = [];
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const key = `${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)}`;
      
      if (!vertexMap.has(key)) {
        vertexMap.set(key, uniqueVertices.length);
        uniqueVertices.push(new CANNON.Vec3(x, y, z));
      }
    }
    
    const faces = [];
    for (let i = 0; i < position.count; i += 3) {
      const face = [];
      for (let j = 0; j < 3; j++) {
        const x = position.getX(i + j);
        const y = position.getY(i + j);
        const z = position.getZ(i + j);
        const key = `${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)}`;
        face.push(vertexMap.get(key));
      }
      faces.push(face);
    }
    
    return new CANNON.ConvexPolyhedron({ vertices: uniqueVertices, faces });
  }
  
  function groupFacesByNormal(faceData, threshold = 0.99) {
    const groups = [];
    
    for (const face of faceData) {
      let foundGroup = false;
      for (const group of groups) {
        if (face.normal.dot(group.normal) > threshold) {
          group.faces.push(face);
          group.center.add(face.center);
          foundGroup = true;
          break;
        }
      }
      if (!foundGroup) {
        groups.push({
          normal: face.normal.clone(),
          center: face.center.clone(),
          faces: [face]
        });
      }
    }
    
    groups.forEach(g => g.center.divideScalar(g.faces.length));
    return groups;
  }
  
  function extractFaceData(geometry) {
    let geo = geometry;
    if (geo.index) geo = geo.toNonIndexed();
    
    const position = geo.attributes.position;
    const faceCount = position.count / 3;
    const faceData = [];
    
    for (let i = 0; i < faceCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(position, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(position, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(position, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      const center = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
      
      faceData.push({ normal, center, faceIndex: i });
    }
    
    return faceData;
  }
  
  function getTopFaceValue(die) {
    const worldUp = new THREE.Vector3(0, 1, 0);
    const worldQuat = new THREE.Quaternion();
    die.mesh.getWorldQuaternion(worldQuat);
    const invQuat = worldQuat.clone().invert();
    const localUp = worldUp.clone().applyQuaternion(invQuat);
    
    let maxDot = -Infinity;
    let topGroupIndex = 0;
    const isD4 = die.type === 'd4';
    
    for (let i = 0; i < die.faceGroups.length; i++) {
      const group = die.faceGroups[i];
      const dot = isD4 ? -group.normal.dot(localUp) : group.normal.dot(localUp);
      if (dot > maxDot) {
        maxDot = dot;
        topGroupIndex = i;
      }
    }
    
    const values = FACE_VALUES[die.type];
    let value = values[topGroupIndex % values.length];
    if (die.type === 'd10' && value === 0) value = 10;
    
    return value;
  }
  
  // Get color for a die based on rainbow mode and roll context
  // - If single die type: each die gets random color
  // - If multiple die types: same type = same color, different types = different colors
  function getDieColor(type, isSingleTypeRoll) {
    if (currentRainbowMode && currentDiceSet === 'resin') {
      const colors = DICE_COLORS['resin'];
      
      if (isSingleTypeRoll) {
        // Single type roll: each die gets a random color
        const randomColor = getRandomColor('resin');
        return {
          albedo: randomColor.hex,
          number: randomColor.numberColor
        };
      } else {
        // Multi-type roll: same type = same color, different types = different colors
        if (!rainbowColorMap.has(type)) {
          // Find a color not yet used by another type
          const usedHexes = new Set([...rainbowColorMap.values()].map(c => c.hex));
          let availableColors = colors.filter(c => !usedHexes.has(c.hex));
          
          // If all colors used, allow any color
          if (availableColors.length === 0) availableColors = colors;
          
          const randomIndex = Math.floor(Math.random() * availableColors.length);
          rainbowColorMap.set(type, availableColors[randomIndex]);
        }
        const color = rainbowColorMap.get(type);
        return {
          albedo: color.hex,
          number: color.numberColor
        };
      }
    }
    return {
      albedo: currentAlbedoColor,
      number: currentNumberColor
    };
  }
  
  function createDie(type, position, isSingleTypeRoll) {
    // Get the color for this specific die
    const dieColors = getDieColor(type, isSingleTypeRoll);
    
    const diceMesh = diceAssetManager.getDice(type, dieColors.albedo, dieColors.number);
    if (!diceMesh) return null;

    let visualMesh = null;
    let collisionGeometry = null;
    
    diceMesh.traverse((child) => {
      if (child.name === 'Dice' || child.name.toLowerCase().includes('collision') || child.name.toLowerCase().includes('collider')) {
        if (child.geometry) {
          collisionGeometry = child.geometry.clone();
          child.visible = false;
        }
      } else if (child.isMesh) {
        visualMesh = child;
      }
    });
    
    if (!collisionGeometry && visualMesh) collisionGeometry = visualMesh.geometry.clone();
    if (!collisionGeometry) return null;

    const box = new THREE.Box3();
    if (visualMesh) box.setFromObject(visualMesh);
    else box.setFromObject(diceMesh);
    const modelSize = new THREE.Vector3();
    box.getSize(modelSize);
    
    const maxDim = Math.max(modelSize.x, modelSize.y, modelSize.z);
    const targetSize = getTargetSize(); // Use responsive target size
    const scaleMultiplier = DICE_SCALE_MULTIPLIERS[type] || 1.0;
    const scale = (maxDim > 0 ? targetSize / maxDim : targetSize) * scaleMultiplier;
    
    diceMesh.scale.set(scale, scale, scale);
    diceMesh.position.copy(position);
    
    // Disable frustum culling so dice render even when starting outside camera view
    diceMesh.frustumCulled = false;
    diceMesh.traverse((child) => {
      if (child.isMesh) {
        child.frustumCulled = false;
      }
    });
    
    let physicsGeometry = collisionGeometry.clone();
    if (physicsGeometry.index) physicsGeometry = physicsGeometry.toNonIndexed();
    physicsGeometry.scale(scale, scale, scale);
    
    const shape = createConvexPolyhedron(physicsGeometry);
    
    let faceGeometry = collisionGeometry.clone();
    if (faceGeometry.index) faceGeometry = faceGeometry.toNonIndexed();
    const faceData = extractFaceData(faceGeometry);
    const faceGroups = groupFacesByNormal(faceData);
    
    const body = new CANNON.Body({
      mass: 1.0,
      shape: shape,
      position: new CANNON.Vec3(position.x, position.y, position.z),
      material: world.diceMaterial,
      linearDamping: 0.01,
      angularDamping: 0.01,
      allowSleep: false
    });
    
    body.quaternion.setFromEuler(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    );
    
    body.addEventListener('collide', (e) => {
      const impactVelocity = Math.abs(e.contact.getImpactVelocityAlongNormal());
      
      // Determine collision type for sound
      let soundType = 'floor';
      if (e.body.isWall) {
        soundType = 'wall';
      } else if (e.body.isDie) {
        soundType = 'dice';
      }
      
      playDiceSound(impactVelocity, soundType);
      
      if (e.body.isWall && impactVelocity > 2) {
        const now = Date.now();
        if (e.body.wallName !== body.lastWallHit || now - (body.lastWallHitTime || 0) > 200) {
          body.wallHits = (body.wallHits || 0) + 1;
          body.wallsHit = body.wallsHit || new Set();
          body.wallsHit.add(e.body.wallName);
          body.lastWallHit = e.body.wallName;
          body.lastWallHitTime = now;
        }
      }
    });
    
    body.isDie = true; // Mark as a die for collision detection
    body.wallHits = 0;
    body.wallsHit = new Set();
    
    return { mesh: diceMesh, body, type, faceData, faceGroups };
  }
  
  function cleanup() {
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
    if (fireworksAnimationId) { cancelAnimationFrame(fireworksAnimationId); fireworksAnimationId = null; }
    showFireworks = false;
    particles = [];
    fireworks = [];
    
    if (settleCheckInterval) { clearInterval(settleCheckInterval); settleCheckInterval = null; }
    if (forceSettleTimeout) { clearTimeout(forceSettleTimeout); forceSettleTimeout = null; }
    
    if (dice.length > 0 && scene && world) {
      dice.forEach(d => {
        if (d.mesh) {
          d.mesh.traverse((child) => {
            if (child.isMesh && child.material) {
              ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach(key => {
                if (child.material[key]) child.material[key].dispose();
              });
              child.material.dispose();
            }
          });
          scene.remove(d.mesh);
        }
        if (d.body) world.removeBody(d.body);
      });
    }
    dice = [];
    diceResults = [];
    advDisResult = null;
    rainbowColorMap.clear();
    
    leftWall = rightWall = frontWall = backWall = null;
    
    if (renderer) { renderer.dispose(); renderer = null; }
    if (container) container.innerHTML = '';
    
    scene = camera = world = null;
    isRolling = false;
    hasSettled = false;
    finalTotal = 0;
  }
  
  async function initScene() {
    if (!container) return;
    
    cleanup();
    isLoading = true;
    loadError = null;
    
    // Preload sounds and dice assets in parallel
    preloadSounds();
    
    try {
      // Wait for both dice assets and sounds to load
      await Promise.all([
        diceAssetManager.loadSet(currentDiceSet),
        soundLoadingPromise || Promise.resolve() // Wait for sounds if loading
      ]);
    } catch (e) {
      loadError = 'Failed to load dice models';
      isLoading = false;
      return;
    }
    
    if (!container) return;  
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    scene = new THREE.Scene();
    
    const aspect = width / height;
    const baseHeight = 800;
    const baseFrustumSize = 15;
    const frustumSize = baseFrustumSize * (height / baseHeight);
    camera = new THREE.OrthographicCamera(
      -frustumSize * aspect / 2, frustumSize * aspect / 2,
      frustumSize / 2, -frustumSize / 2, 0.1, 100
    );
    camera.position.set(0, 20, 0);
    camera.lookAt(0, 0, 0);
    
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);
    
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight.position.set(5, 20, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);
    
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(-5, 15, -5);
    scene.add(directionalLight2);
    
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.2);
    fillLight.position.set(0, -10, 0);
    scene.add(fillLight);
    
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x444444);
    scene.environment = pmremGenerator.fromScene(envScene, 0).texture;
    pmremGenerator.dispose();
    
    world = new CANNON.World();
    world.gravity.set(0, -50, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.solver.iterations = 15;
    world.solver.tolerance = 0.01;
    world.allowSleep = true;
    world.defaultContactMaterial.friction = 0.15;
    world.defaultContactMaterial.restitution = 0.3;
    
    const groundMaterial = new CANNON.Material('ground');
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: groundMaterial
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    groundBody.position.y = -2.5;
    world.addBody(groundBody);
    
    world.diceMaterial = new CANNON.Material('dice');
    world.addContactMaterial(new CANNON.ContactMaterial(groundMaterial, world.diceMaterial, { friction: 0.15, restitution: 0.3 }));
    
    const wallThickness = 6;
    const wallHeight = 50;
    const wallLength = 500;
    const halfWidth = (frustumSize * aspect) / 2;
    const halfDepth = frustumSize / 2;

    bounds.maxX = Math.max(6, halfWidth - 1.5);
    bounds.maxZ = Math.max(4, halfDepth - 1.5);
    
    const wallMaterial = new CANNON.Material('wall');
    world.addContactMaterial(new CANNON.ContactMaterial(wallMaterial, world.diceMaterial, { friction: 0.1, restitution: 0.7 }));
    world.addContactMaterial(new CANNON.ContactMaterial(world.diceMaterial, world.diceMaterial, { friction: 0.2, restitution: 0.4 }));
    
    const createWall = (x, z, isXWall, name) => {
      const shape = isXWall 
        ? new CANNON.Box(new CANNON.Vec3(wallThickness, wallHeight, wallLength))
        : new CANNON.Box(new CANNON.Vec3(wallLength, wallHeight, wallThickness));
      const wall = new CANNON.Body({ type: CANNON.Body.STATIC, shape, material: wallMaterial });
      wall.position.set(x, 0, z);
      wall.isWall = true;
      wall.wallName = name;
      world.addBody(wall);
      return wall;
    };
    
    leftWall = createWall(-halfWidth - wallThickness, 0, true, 'left');
    rightWall = createWall(halfWidth + wallThickness, 0, true, 'right');
    frontWall = createWall(0, halfDepth + wallThickness, false, 'front');
    backWall = createWall(0, -halfDepth - wallThickness, false, 'back');
    
    isLoading = false;
  }
  
  function throwDice() {
    if (!scene || !world) return;
    
    dice.forEach(d => {
      if (d.mesh) scene.remove(d.mesh);
      if (d.body) world.removeBody(d.body);
    });
    dice = [];
    diceResults = [];
    advDisResult = null;
    rainbowColorMap.clear();
    
    hasSettled = false;
    isRolling = false; // Don't start physics yet - wait until shaders compiled
    finalTotal = 0;
    
    showFireworks = false;
    if (fireworksAnimationId) { cancelAnimationFrame(fireworksAnimationId); fireworksAnimationId = null; }
    particles = [];
    fireworks = [];
    
    if (settleCheckInterval) clearInterval(settleCheckInterval);
    if (forceSettleTimeout) clearTimeout(forceSettleTimeout);

    lastTime = 0;
    accumulator = 0;
    initAudio();
    
    // Determine actual dice to roll (handle advantage/disadvantage)
    let actualDiceToRoll = [...diceToRoll];
    const isAdvDis = advantageMode && diceToRoll.length === 1 && 
                     diceToRoll[0].type === 'd20' && diceToRoll[0].count === 1;
    
    if (isAdvDis) {
      // Roll 2d20 instead of 1d20
      actualDiceToRoll = [{ type: 'd20', count: 2 }];
    }
    
    // Determine if this is a single-type roll (for rainbow coloring)
    const isSingleTypeRoll = actualDiceToRoll.length === 1;
    
    // First, prepare all dice configurations
    const diceConfigs = [];
    for (const { type, count } of actualDiceToRoll) {
      for (let i = 0; i < count; i++) {
        const startCorner = Math.floor(Math.random() * 4);
        let x, z, targetX, targetZ;
        const spawnOffset = 2;
        
        switch (startCorner) {
          case 0: x = -bounds.maxX - spawnOffset; z = bounds.maxZ + spawnOffset * 0.5; targetX = bounds.maxX * 0.9; targetZ = -bounds.maxZ * 0.9; break;
          case 1: x = bounds.maxX + spawnOffset; z = bounds.maxZ + spawnOffset * 0.5; targetX = -bounds.maxX * 0.9; targetZ = -bounds.maxZ * 0.9; break;
          case 2: x = -bounds.maxX - spawnOffset; z = -bounds.maxZ - spawnOffset * 0.5; targetX = bounds.maxX * 0.9; targetZ = bounds.maxZ * 0.9; break;
          case 3: x = bounds.maxX + spawnOffset; z = -bounds.maxZ - spawnOffset * 0.5; targetX = -bounds.maxX * 0.9; targetZ = bounds.maxZ * 0.9; break;
        }
        
        x += (Math.random() - 0.5) * 2;
        z += (Math.random() - 0.5) * 1;
        const y = 4 + Math.random() * 2;
        
        const cornerAngle = Math.atan2(targetZ - z, targetX - x);
        const throwAngle = cornerAngle + (Math.random() - 0.5) * Math.PI / 11;
        const throwForce = 55 + Math.random() * 30;
        const forwardSpinSpeed = 22 + Math.random() * 8;
        const tumbleAmount = 8 + Math.random() * 6;
        
        diceConfigs.push({
          type,
          position: new THREE.Vector3(x, y, z),
          velocity: {
            x: Math.cos(throwAngle) * throwForce,
            y: -1 - Math.random() * 2,
            z: Math.sin(throwAngle) * throwForce
          },
          angularVelocity: {
            x: Math.sin(throwAngle) * forwardSpinSpeed + (Math.random() - 0.5) * tumbleAmount,
            y: (Math.random() - 0.5) * tumbleAmount,
            z: -Math.cos(throwAngle) * forwardSpinSpeed + (Math.random() - 0.5) * tumbleAmount
          }
        });
      }
    }
    
    // Create all dice synchronously
    const createdDice = diceConfigs.map(config => 
      createDie(config.type, config.position, isSingleTypeRoll)
    );
    
    // Add all dice to scene at once
    createdDice.forEach((die, index) => {
      if (die) {
        const config = diceConfigs[index];
        die.body.velocity.set(config.velocity.x, config.velocity.y, config.velocity.z);
        die.body.angularVelocity.set(config.angularVelocity.x, config.angularVelocity.y, config.angularVelocity.z);
        
        scene.add(die.mesh);
        world.addBody(die.body);
        dice.push(die);
        
        // Force texture upload for each die's materials
        die.mesh.traverse((child) => {
          if (child.isMesh && child.material) {
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach(mat => {
              // Force material to be ready
              mat.needsUpdate = true;
              // Force texture uploads if initTexture exists
              if (renderer.initTexture) {
                if (mat.map) renderer.initTexture(mat.map);
                if (mat.normalMap) renderer.initTexture(mat.normalMap);
                if (mat.roughnessMap) renderer.initTexture(mat.roughnessMap);
                if (mat.metalnessMap) renderer.initTexture(mat.metalnessMap);
              }
            });
          }
        });
      }
    });
    
    console.log(`Created ${dice.length} dice, compiling shaders...`);
    
    // Force WebGL to compile shaders for all dice materials immediately
    // This prevents the "pop-in" effect when materials compile lazily
    if (renderer && scene && camera) {
      renderer.compile(scene, camera);
      // Do multiple render passes to ensure everything is uploaded to GPU
      renderer.render(scene, camera);
      renderer.render(scene, camera);
    }
    
    console.log(`Shaders compiled, waiting for GPU...`);
    
    // Delay physics start by a few frames to ensure all GPU uploads complete
    // This fixes dice "popping in" late on large pools
    let warmupFrames = 3;
    const startPhysics = () => {
      warmupFrames--;
      if (warmupFrames > 0) {
        requestAnimationFrame(startPhysics);
      } else {
        console.log(`Starting physics...`);
        isRolling = true;
        settleCheckInterval = setInterval(checkIfSettled, 80);
        forceSettleTimeout = setTimeout(forceSettle, 4500);
      }
    };
    requestAnimationFrame(startPhysics);
  }
  
  function checkIfSettled() {
    if (dice.length === 0 || hasSettled) return;
    
    const velocityThreshold = 0.3;
    const angularThreshold = 0.3;
    const stackedHeight = 0.5; // Dice on ground are around y=-1.25, stacked dice are y > 0
    
    // First check if any die is sitting too high (stacked on another)
    for (const die of dice) {
      const speed = Math.sqrt(
        die.body.velocity.x ** 2 + 
        die.body.velocity.y ** 2 + 
        die.body.velocity.z ** 2
      );
      
      // If die is elevated and nearly stopped, nudge it to slide off
      if (die.body.position.y > stackedHeight && speed < 1) {
        // Give it a random horizontal push to slide off
        const angle = Math.random() * Math.PI * 2;
        die.body.velocity.x += Math.cos(angle) * 3;
        die.body.velocity.z += Math.sin(angle) * 3;
        return; // Check again next frame
      }
    }
    
    // If no dice are stacked, check if all have stopped moving
    const allStopped = dice.every(die => {
      const vel = die.body.velocity;
      const angVel = die.body.angularVelocity;
      const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
      const angSpeed = Math.sqrt(angVel.x * angVel.x + angVel.y * angVel.y + angVel.z * angVel.z);
      
      return speed < velocityThreshold && angSpeed < angularThreshold;
    });
    
    if (allStopped) finishRoll();
  }
  
  function forceSettle() {
    if (hasSettled) return;
    
    // Check if any dice are stacked - if so, knock them down first
    const stackedHeight = 0.5;
    let hasStackedDice = false;
    
    for (const die of dice) {
      if (die.body.position.y > stackedHeight) {
        hasStackedDice = true;
        const angle = Math.random() * Math.PI * 2;
        die.body.velocity.x = Math.cos(angle) * 5;
        die.body.velocity.z = Math.sin(angle) * 5;
      }
    }
    
    if (hasStackedDice) {
      // Give them time to slide off, then check again
      forceSettleTimeout = setTimeout(forceSettle, 500);
      return;
    }
    
    // All dice are at ground level - stop everything and finish
    dice.forEach(die => {
      die.body.velocity.set(0, 0, 0);
      die.body.angularVelocity.set(0, 0, 0);
    });
    
    if (world) world.step(1/60);
    dice.forEach(die => {
      die.mesh.position.copy(die.body.position);
      die.mesh.quaternion.copy(die.body.quaternion);
    });
    
    finishRoll();
  }
  
  function finishRoll() {
    if (hasSettled) return;
    
    hasSettled = true;
    isRolling = false;
    
    if (settleCheckInterval) { clearInterval(settleCheckInterval); settleCheckInterval = null; }
    if (forceSettleTimeout) { clearTimeout(forceSettleTimeout); forceSettleTimeout = null; }
    
    const results = dice.map(die => ({ type: die.type, value: getTopFaceValue(die) }));
    diceResults = results;
    
    // Handle advantage/disadvantage
    const isAdvDis = advantageMode && diceToRoll.length === 1 && 
                     diceToRoll[0].type === 'd20' && diceToRoll[0].count === 1;
    
    let effectiveTotal;
    if (isAdvDis && results.length === 2) {
      const [r1, r2] = results.map(r => r.value);
      if (advantageMode === 'advantage') {
        const kept = Math.max(r1, r2);
        const discarded = Math.min(r1, r2);
        advDisResult = { kept, discarded, mode: 'advantage' };
        effectiveTotal = kept + modifier;
      } else {
        const kept = Math.min(r1, r2);
        const discarded = Math.max(r1, r2);
        advDisResult = { kept, discarded, mode: 'disadvantage' };
        effectiveTotal = kept + modifier;
      }
      finalTotal = effectiveTotal;
      
      // Check for nat 20 on the kept die
      if (advDisResult.kept === 20) {
        setTimeout(() => initFireworks(), 200);
      }
    } else {
      const hasNat20 = results.some(r => r.type === 'd20' && r.value === 20);
      if (hasNat20) setTimeout(() => initFireworks(), 200);
      
      const total = results.reduce((sum, r) => sum + r.value, 0) + modifier;
      finalTotal = total;
    }
    
    dispatch('result', { dice: results, total: finalTotal, modifier, advantageMode, advDisResult });
  }
  
  function animate(currentTime = 0) {
    animationId = requestAnimationFrame(animate);
    
    if (world && isRolling && dice.length > 0) {
      if (lastTime === 0) lastTime = currentTime;
      
      const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;
      accumulator += deltaTime;
      
      while (accumulator >= fixedTimeStep) {
        world.step(fixedTimeStep);
        accumulator -= fixedTimeStep;
      }
      
      dice.forEach(die => {
        if (Math.abs(die.body.position.x) > bounds.maxX) {
          die.body.position.x = Math.sign(die.body.position.x) * bounds.maxX;
          die.body.velocity.x *= -0.8;
        }
        if (Math.abs(die.body.position.z) > bounds.maxZ) {
          die.body.position.z = Math.sign(die.body.position.z) * bounds.maxZ;
          die.body.velocity.z *= -0.8;
        }
        if (die.body.position.y < -5) {
          die.body.position.y = 4;
          die.body.velocity.y = 0;
        }
        
        die.mesh.position.copy(die.body.position);
        die.mesh.quaternion.copy(die.body.quaternion);
      });
    }
    
    if (renderer && scene && camera) renderer.render(scene, camera);
  }
  
  function onResize() {
    if (!camera || !renderer) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    
    if (fireworksCanvas) {
      fireworksCanvas.width = width;
      fireworksCanvas.height = height;
    }
    
    const frustumSize = 15 * (height / 800);
    const halfWidth = (frustumSize * aspect) / 2;
    const halfDepth = frustumSize / 2;
    
    bounds.maxX = Math.max(6, halfWidth - 1.5);
    bounds.maxZ = Math.max(4, halfDepth - 1.5);
    
    const wallThickness = 6;
    if (leftWall) leftWall.position.set(-halfWidth - wallThickness, 0, 0);
    if (rightWall) rightWall.position.set(halfWidth + wallThickness, 0, 0);
    if (frontWall) frontWall.position.set(0, 0, halfDepth + wallThickness);
    if (backWall) backWall.position.set(0, 0, -halfDepth - wallThickness);
    
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfDepth;
    camera.bottom = -halfDepth;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(width, height);
  }
  
  function close() {
    cleanup();
    dispatch('close');
  }
  
  function reroll() {
    throwDice();
  }
  
  function groupResultsByType(results) {
    const grouped = {};
    results.forEach(r => {
      if (!grouped[r.type]) grouped[r.type] = [];
      grouped[r.type].push(r.value);
    });
    return grouped;
  }
  
  let pixelRatioMediaQuery;
  let pixelRatioHandler;
  
  onMount(() => {
    window.addEventListener('resize', onResize);
    
    // Preload dice assets on mount so they're ready when user rolls
    diceAssetManager.loadSet(currentDiceSet).catch(e => {
      console.warn('Failed to preload dice:', e);
    });
    
    pixelRatioHandler = () => {
      onResize();
      if (pixelRatioMediaQuery) pixelRatioMediaQuery.removeEventListener('change', pixelRatioHandler);
      pixelRatioMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      pixelRatioMediaQuery.addEventListener('change', pixelRatioHandler);
    };
    
    pixelRatioMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    pixelRatioMediaQuery.addEventListener('change', pixelRatioHandler);
  });
  
  onDestroy(() => {
    cleanup();
    unsubscribe();
    window.removeEventListener('resize', onResize);
    if (pixelRatioMediaQuery && pixelRatioHandler) pixelRatioMediaQuery.removeEventListener('change', pixelRatioHandler);
  });
  
  $: if (visible && container) {
    // Preload sounds on first user interaction (when overlay opens)
    preloadSounds();
    initScene().then(() => {
      if (!loadError) {
        // Create and add dice to scene FIRST
        throwDice();
        // Now start animation loop - dice are already in scene and compiled
        animate();
      }
    });
  }
  
  $: if (!visible) cleanup();
  
  $: groupedResults = groupResultsByType(diceResults);
  $: hasMultipleDiceTypes = Object.keys(groupedResults).length > 1;
</script>

{#if visible}
  <div class="dice-overlay" on:click={close} on:keydown={(e) => e.key === 'Escape' && close()} role="button" tabindex="0">
    <div class="dice-container" bind:this={container} on:click|stopPropagation></div>
    
    <canvas class="fireworks-canvas" class:active={showFireworks} bind:this={fireworksCanvas}></canvas>
    
    {#if isLoading}
      <div class="loading-overlay">
        <div class="loading-spinner"></div>
        <span>Loading dice...</span>
      </div>
    {/if}
    
    {#if loadError}
      <div class="error-overlay">
        <span class="error-text">{loadError}</span>
        <button class="close-btn" on:click={close}>Close</button>
      </div>
    {/if}
    
    {#if hasSettled && !loadError}
      <div class="results-overlay" on:click|stopPropagation>
        {#if showFireworks}
          <span class="nat20-text">NAT 20!</span>
        {/if}
        
        <!-- Advantage/Disadvantage display -->
        {#if advDisResult}
          <div class="adv-dis-display">
            <span class="adv-dis-label">{advDisResult.mode === 'advantage' ? 'Advantage' : 'Disadvantage'}</span>
            <div class="adv-dis-values">
              <span class="kept-value" class:nat20={advDisResult.kept === 20} class:nat1={advDisResult.kept === 1}>{advDisResult.kept}</span>
              <span class="discarded-value">{advDisResult.discarded}</span>
            </div>
          </div>
        {:else}
          <!-- Individual dice results - clean minimal display -->
          <div class="dice-results-breakdown">
            {#each Object.entries(groupedResults) as [dieType, values]}
              <div class="die-type-row">
                <span class="die-type-label">{dieType}:</span>
                <span class="die-values">
                  {#each values as value, i}
                    <span class="die-value" class:nat20={dieType === 'd20' && value === 20} class:nat1={dieType === 'd20' && value === 1}>{value}</span>{#if i < values.length - 1}<span class="value-sep">+</span>{/if}
                  {/each}
                </span>
              </div>
            {/each}
            {#if modifier !== 0}
              <div class="die-type-row modifier-row">
                <span class="die-type-label">mod:</span>
                <span class="die-values">{modifier > 0 ? '+' : ''}{modifier}</span>
              </div>
            {/if}
          </div>
        {/if}
        
        <!-- Only show total for single dice type (or adv/dis) -->
        {#if !hasMultipleDiceTypes || advDisResult}
          <div class="total-row">
            <span class="total" class:nat20={showFireworks}>{finalTotal}</span>
          </div>
        {/if}
        
        <div class="result-buttons">
          <button class="reroll-btn" on:click|stopPropagation={reroll}>Roll Again</button>
          <button class="close-btn" on:click={close}>Close</button>
        </div>
      </div>
    {/if}
    
    <!-- Sound Tuning Panel -->
    <div class="sound-tuning-container" class:expanded={showSoundPanel} on:click|stopPropagation>
      <button class="sound-toggle-btn" on:click={() => showSoundPanel = !showSoundPanel}>
        🔊
      </button>
      
      {#if showSoundPanel}
        <div class="sound-panel">
          <div class="sound-panel-header">
            <span>Sound</span>
            <label class="sound-enabled-toggle">
              <input type="checkbox" bind:checked={soundEnabled} />
              <span>{soundEnabled ? 'On' : 'Off'}</span>
            </label>
          </div>
          
          <div class="sound-sliders" class:disabled={!soundEnabled}>
            <div class="slider-row">
              <label>Volume: {Math.round(soundVolume * 100)}%</label>
              <input type="range" min="0" max="100" value={soundVolume * 100} on:input={(e) => soundVolume = e.target.value / 100} />
            </div>
            
            <div class="select-row">
              <label>Surface</label>
              <select bind:value={soundSurface}>
                <option value="felt">Felt</option>
                <option value="wood">Wood</option>
                <option value="testing">Testing</option>
              </select>
            </div>
          </div>
        </div>
      {/if}
    </div>

  </div>
{/if}

<style>
  .dice-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10000;
    cursor: pointer;
    background: rgba(0, 0, 0, 0.45);
  }
  
  .dice-container {
    width: 100%;
    height: 100%;
  }
  
  .dice-container :global(canvas) {
    display: block;
  }
  
  .fireworks-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 10001;
    opacity: 0;
    transition: opacity 0.3s;
  }
  
  .fireworks-canvas.active {
    opacity: 1;
  }
  
  .loading-overlay,
  .error-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 32px;
    background: rgba(0, 0, 0, 0.85);
    border-radius: 16px;
    color: white;
    font-size: 1.2rem;
  }
  
  .loading-spinner {
    width: 40px;
    height: 40px;
    border: 3px solid rgba(255, 255, 255, 0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  .error-text {
    color: #f87171;
  }
  
  .results-overlay {
    position: absolute;
    bottom: 15%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 16px 24px;
    background: rgba(0, 0, 0, 0.9);
    border-radius: 12px;
    animation: fadeIn 0.3s ease-out;
    min-width: 140px;
  }
  
  @keyframes fadeIn {
    from { opacity: 0; transform: translateX(-50%) translateY(20px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  
  /* Advantage/Disadvantage display */
  .adv-dis-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  
  .adv-dis-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: rgba(255, 255, 255, 0.5);
  }
  
  .adv-dis-values {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }
  
  .kept-value {
    font-size: 1.4rem;
    font-weight: 700;
    color: white;
  }
  
  .kept-value.nat20 {
    color: #ffd700;
    text-shadow: 0 0 8px #ffd700;
  }
  
  .kept-value.nat1 {
    color: #ef4444;
  }
  
  .discarded-value {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.3);
    text-decoration: line-through;
  }
  
  .dice-results-breakdown {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }
  
  .die-type-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  
  .die-type-label {
    font-size: 0.85rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.5);
    min-width: 36px;
  }
  
  .die-values {
    display: flex;
    align-items: baseline;
    gap: 4px;
    flex-wrap: wrap;
    font-size: 1.1rem;
    font-weight: 600;
    color: white;
  }
  
  .die-value {
    /* Clean, no background boxes */
  }
  
  .die-value.nat20 {
    color: #ffd700;
    text-shadow: 0 0 8px #ffd700;
  }
  
  .die-value.nat1 {
    color: #ef4444;
  }
  
  .value-sep {
    color: rgba(255, 255, 255, 0.4);
    font-size: 0.9rem;
  }
  
  .modifier-row {
    margin-top: 2px;
    padding-top: 4px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .total-row {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 8px;
    padding-top: 10px;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    width: 100%;
  }
  
  .total {
    font-size: 2.5rem;
    font-weight: 800;
    color: white;
    line-height: 1;
  }
  
  .total.nat20 {
    color: #ffd700;
    text-shadow: 0 0 20px #ffd700, 0 0 40px #ff8c00;
    animation: nat20Pulse 0.5s ease-in-out infinite;
  }
  
  .nat20-text {
    font-size: 1.8rem;
    font-weight: 900;
    color: #ffd700;
    text-shadow: 0 0 20px #ffd700, 0 0 40px #ff8c00;
    animation: nat20Bounce 0.6s ease-in-out infinite;
    letter-spacing: 0.1em;
  }
  
  @keyframes nat20Pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }
  
  @keyframes nat20Bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  
  .result-buttons {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }
  
  .reroll-btn, .results-overlay .close-btn {
    padding: 8px 20px;
    border: none;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .reroll-btn {
    background: #8b5cf6;
    color: white;
  }
  
  .reroll-btn:hover {
    background: #7c3aed;
    transform: scale(1.05);
  }
  
  .results-overlay .close-btn {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.7);
  }
  
  .results-overlay .close-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    color: white;
  }
  
  /* Sound Tuning Panel */
  .sound-tuning-container {
    position: absolute;
    bottom: 20px;
    left: 20px;
    z-index: 10002;
  }
  
  .sound-toggle-btn {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    font-size: 1.2rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s;
  }
  
  .sound-toggle-btn:hover {
    background: rgba(0, 0, 0, 0.85);
    transform: scale(1.1);
  }
  
  .sound-tuning-container.expanded .sound-toggle-btn {
    background: rgba(139, 92, 246, 0.9);
  }
  
  .sound-panel {
    position: absolute;
    bottom: 54px;
    left: 0;
    background: rgba(0, 0, 0, 0.9);
    border-radius: 12px;
    padding: 16px;
    width: 200px;
  }
  
  .sound-panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid rgba(255,255,255,0.2);
    color: white;
    font-weight: 600;
  }
  
  .sound-enabled-toggle {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.85rem;
    cursor: pointer;
    font-weight: normal;
  }
  
  .sound-enabled-toggle input {
    width: 14px;
    height: 14px;
  }
  
  .sound-sliders {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  
  .sound-sliders.disabled {
    opacity: 0.4;
    pointer-events: none;
  }
  
  .sound-panel .slider-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .sound-panel .slider-row label {
    font-size: 0.75rem;
    color: rgba(255,255,255,0.7);
  }
  
  .sound-panel .slider-row input[type="range"] {
    width: 100%;
    height: 4px;
    -webkit-appearance: none;
    background: rgba(255,255,255,0.2);
    border-radius: 2px;
    cursor: pointer;
  }
  
  .sound-panel .slider-row input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    background: #8b5cf6;
    border-radius: 50%;
    cursor: pointer;
  }
  
  .sound-panel .select-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .sound-panel .select-row label {
    font-size: 0.75rem;
    color: rgba(255,255,255,0.7);
  }
  
  .sound-panel .select-row select {
    width: 100%;
    padding: 8px 10px;
    background: #2a2a2a;
    border: 1px solid rgba(255,255,255,0.3);
    border-radius: 6px;
    color: white;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23ffffff' d='M6 8L2 4h8z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    padding-right: 30px;
  }
  
  .sound-panel .select-row select:focus {
    outline: none;
    border-color: #8b5cf6;
  }
  
  .sound-panel .select-row select:hover {
    border-color: rgba(255,255,255,0.5);
  }
  
  .sound-panel .select-row select option {
    background: #2a2a2a;
    color: white;
    padding: 8px;
  }

</style>
