<script>
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import * as THREE from 'three';
  import * as CANNON from 'cannon-es';
  
  export let diceToRoll = [];
  export let visible = false;
  export let modifier = 0;
  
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
  let lastCollisionTime = 0;
  let finalTotal = 0;
  
  // Dice colors
  const diceColors = {
    d4: '#f472b6',
    d6: '#fbbf24',
    d8: '#34d399',
    d10: '#22d3ee',
    d12: '#a78bfa',
    d20: '#f87171'
  };
  
  function initAudio() {
    if (!audioContext) {
      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
      } catch(e) {}
    }
  }
  
  function playCollisionSound(velocity) {
    if (!audioContext) return;
    const now = Date.now();
    if (now - lastCollisionTime < 50) return;
    lastCollisionTime = now;
    
    const volume = Math.min(velocity / 10, 0.3);
    if (volume < 0.02) return;
    
    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.setValueAtTime(150 + Math.random() * 100, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch(e) {}
  }
  
  // Create texture with number for a face - SAME SIZE for all dice
  function createFaceTexture(number, bgColor) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
    
    // Gradient for depth
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, 'rgba(255,255,255,0.12)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    
    // Number - SAME SIZE for all dice (matching d6)
    ctx.fillStyle = 'white';
    ctx.font = `bold ${size * 0.5}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 4;
    ctx.fillText(number.toString(), size/2, size/2);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }
  
  // Convert Three.js geometry to Cannon.js ConvexPolyhedron
  function createConvexPolyhedron(geometry) {
    const position = geometry.attributes.position;
    const vertices = [];
    const faces = [];
    
    // Get unique vertices
    const vertexMap = new Map();
    const uniqueVertices = [];
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const key = `${x.toFixed(6)},${y.toFixed(6)},${z.toFixed(6)}`;
      
      if (!vertexMap.has(key)) {
        vertexMap.set(key, uniqueVertices.length);
        uniqueVertices.push(new CANNON.Vec3(x, y, z));
      }
    }
    
    // Build faces from triangles
    for (let i = 0; i < position.count; i += 3) {
      const face = [];
      for (let j = 0; j < 3; j++) {
        const x = position.getX(i + j);
        const y = position.getY(i + j);
        const z = position.getZ(i + j);
        const key = `${x.toFixed(6)},${y.toFixed(6)},${z.toFixed(6)}`;
        face.push(vertexMap.get(key));
      }
      faces.push(face);
    }
    
    return new CANNON.ConvexPolyhedron({ vertices: uniqueVertices, faces });
  }
  
  // ============== D6 (Cube) ==============
  function createD6(size, color) {
    const geometry = new THREE.BoxGeometry(size, size, size);
    
    // Standard die: opposite faces sum to 7
    // Box faces in Three.js: +X, -X, +Y, -Y, +Z, -Z
    const faceNumbers = [3, 4, 1, 6, 2, 5];
    const faceNormals = [
      new THREE.Vector3(1, 0, 0),   // +X = 3
      new THREE.Vector3(-1, 0, 0),  // -X = 4
      new THREE.Vector3(0, 1, 0),   // +Y = 1
      new THREE.Vector3(0, -1, 0),  // -Y = 6
      new THREE.Vector3(0, 0, 1),   // +Z = 2
      new THREE.Vector3(0, 0, -1),  // -Z = 5
    ];
    
    const materials = faceNumbers.map(num => 
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    const faceData = faceNumbers.map((num, i) => ({ 
      number: num, 
      normal: faceNormals[i] 
    }));
    
    // Physics shape - box
    const shape = new CANNON.Box(new CANNON.Vec3(size/2, size/2, size/2));
    
    return { geometry, materials, faceData, shape };
  }
  
  // ============== D4 (Tetrahedron) ==============
  function createD4(size, color) {
    let geometry = new THREE.TetrahedronGeometry(size);
    geometry = geometry.toNonIndexed(); // Each face gets own vertices
    geometry.computeVertexNormals();
    
    const posAttr = geometry.attributes.position;
    const faceCount = posAttr.count / 3;
    
    // D4: 4 triangular faces with numbers 1-4
    const numbers = [1, 2, 3, 4];
    const faceData = [];
    
    // Set up UVs for triangular faces - (0.5, 1), (0, 0), (1, 0)
    const uvs = [];
    for (let i = 0; i < faceCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      
      faceData.push({ number: numbers[i % 4], normal });
      
      // UV coordinates: top vertex, bottom-left, bottom-right
      uvs.push(0.5, 1.0, 0.0, 0.0, 1.0, 0.0);
    }
    
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    
    // Material groups
    geometry.clearGroups();
    for (let i = 0; i < faceCount; i++) {
      geometry.addGroup(i * 3, 3, i % 4);
    }
    
    const materials = numbers.map(num =>
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    // Physics shape - convex polyhedron
    const shape = createConvexPolyhedron(geometry);
    
    return { geometry, materials, faceData, shape };
  }
  
  // ============== D8 (Octahedron) ==============
  function createD8(size, color) {
    let geometry = new THREE.OctahedronGeometry(size);
    geometry = geometry.toNonIndexed();
    geometry.computeVertexNormals();
    
    const posAttr = geometry.attributes.position;
    const faceCount = posAttr.count / 3; // 8 faces
    
    // D8: opposite faces sum to 9
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
    const faceData = [];
    
    const uvs = [];
    for (let i = 0; i < faceCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      
      faceData.push({ number: numbers[i % 8], normal });
      uvs.push(0.5, 1.0, 0.0, 0.0, 1.0, 0.0);
    }
    
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.clearGroups();
    for (let i = 0; i < faceCount; i++) {
      geometry.addGroup(i * 3, 3, i % 8);
    }
    
    const materials = numbers.map(num =>
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    const shape = createConvexPolyhedron(geometry);
    
    return { geometry, materials, faceData, shape };
  }
  
  // ============== D10 ==============
  function createD10(size, color) {
    // D10 uses dodecahedron geometry (12 pentagonal faces, but we show 10 numbers)
    // Each pentagon is tessellated into 3 triangles = 36 total triangles
    let geometry = new THREE.DodecahedronGeometry(size * 0.9);
    geometry = geometry.toNonIndexed();
    geometry.computeVertexNormals();
    
    const posAttr = geometry.attributes.position;
    const triangleCount = posAttr.count / 3; // 36 triangles
    const pentagonCount = 12; // 12 pentagonal faces
    
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2]; // 12 values, cycling for last 2
    const faceData = [];
    
    const uvs = [];
    for (let i = 0; i < triangleCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      
      // Each pentagon = 3 triangles, so pentagon index = Math.floor(i / 3)
      const pentagonIndex = Math.floor(i / 3);
      faceData.push({ number: numbers[pentagonIndex], normal });
      uvs.push(0.5, 1.0, 0.0, 0.0, 1.0, 0.0);
    }
    
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.clearGroups();
    
    // Group every 3 triangles (9 vertices) to same material
    for (let i = 0; i < pentagonCount; i++) {
      geometry.addGroup(i * 9, 9, i);
    }
    
    const materials = numbers.map(num =>
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    const shape = createConvexPolyhedron(geometry);
    
    return { geometry, materials, faceData, shape };
  }
  
  // ============== D12 (Dodecahedron) ==============
  function createD12(size, color) {
    // D12: 12 pentagonal faces, each tessellated into 3 triangles = 36 triangles
    let geometry = new THREE.DodecahedronGeometry(size);
    geometry = geometry.toNonIndexed();
    geometry.computeVertexNormals();
    
    const posAttr = geometry.attributes.position;
    const triangleCount = posAttr.count / 3; // 36 triangles
    const pentagonCount = 12; // 12 pentagonal faces
    
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const faceData = [];
    
    const uvs = [];
    for (let i = 0; i < triangleCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      
      // Each pentagon = 3 triangles
      const pentagonIndex = Math.floor(i / 3);
      faceData.push({ number: numbers[pentagonIndex], normal });
      uvs.push(0.5, 1.0, 0.0, 0.0, 1.0, 0.0);
    }
    
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.clearGroups();
    
    // Group every 3 triangles (9 vertices) to same material
    for (let i = 0; i < pentagonCount; i++) {
      geometry.addGroup(i * 9, 9, i);
    }
    
    const materials = numbers.map(num =>
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    const shape = createConvexPolyhedron(geometry);
    
    return { geometry, materials, faceData, shape };
  }
  
  // ============== D20 (Icosahedron) ==============
  function createD20(size, color) {
    let geometry = new THREE.IcosahedronGeometry(size);
    geometry = geometry.toNonIndexed();
    geometry.computeVertexNormals();
    
    const posAttr = geometry.attributes.position;
    const faceCount = posAttr.count / 3; // 20 faces
    
    // D20: 20 faces
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const faceData = [];
    
    const uvs = [];
    for (let i = 0; i < faceCount; i++) {
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3);
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i * 3 + 2);
      
      const edge1 = new THREE.Vector3().subVectors(v1, v0);
      const edge2 = new THREE.Vector3().subVectors(v2, v0);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
      
      faceData.push({ number: numbers[i % 20], normal });
      uvs.push(0.5, 1.0, 0.0, 0.0, 1.0, 0.0);
    }
    
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.clearGroups();
    for (let i = 0; i < faceCount; i++) {
      geometry.addGroup(i * 3, 3, i % 20);
    }
    
    const materials = numbers.map(num =>
      new THREE.MeshStandardMaterial({
        map: createFaceTexture(num, color),
        roughness: 0.4,
        metalness: 0.1
      })
    );
    
    const shape = createConvexPolyhedron(geometry);
    
    return { geometry, materials, faceData, shape };
  }
  
  // Detect which face is pointing up
  function getTopFaceValue(die) {
    const worldUp = new THREE.Vector3(0, 1, 0);
    const invQuat = die.mesh.quaternion.clone().invert();
    const localUp = worldUp.clone().applyQuaternion(invQuat);
    
    let maxDot = -Infinity;
    let topValue = 1;
    
    for (const face of die.faceData) {
      const dot = face.normal.dot(localUp);
      if (dot > maxDot) {
        maxDot = dot;
        topValue = face.number;
      }
    }
    
    return topValue;
  }
  
  function createDie(type, position) {
    const size = 1.5;
    const color = diceColors[type];
    
    let dieData;
    switch(type) {
      case 'd4': dieData = createD4(size, color); break;
      case 'd6': dieData = createD6(size, color); break;
      case 'd8': dieData = createD8(size, color); break;
      case 'd10': dieData = createD10(size, color); break;
      case 'd12': dieData = createD12(size, color); break;
      case 'd20': default: dieData = createD20(size, color); break;
    }
    
    const { geometry, materials, faceData, shape } = dieData;
    
    const mesh = new THREE.Mesh(geometry, materials);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(position);
    mesh.userData.type = type;
    
    // Physics body with proper polyhedron shape
    const body = new CANNON.Body({
      mass: 3,  // Increased mass
      shape: shape,
      position: new CANNON.Vec3(position.x, position.y, position.z),
      material: new CANNON.Material({ friction: 0.9, restitution: 0.7 }),  // Increased friction
      linearDamping: 0.2,
      angularDamping: 0.15,  // Decreased angular damping
      allowSleep: true,
      sleepSpeedLimit: 0.5,
      sleepTimeLimit: 0.5
    });
    
    body.quaternion.setFromEuler(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    );
    
    body.addEventListener('collide', (e) => {
      playCollisionSound(Math.abs(e.contact.getImpactVelocityAlongNormal()));
    });
    
    return { mesh, body, type, faceData };
  }
  
  function cleanup() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
    
    if (settleCheckInterval) {
      clearInterval(settleCheckInterval);
      settleCheckInterval = null;
    }
    if (forceSettleTimeout) {
      clearTimeout(forceSettleTimeout);
      forceSettleTimeout = null;
    }
    
    if (dice.length > 0 && scene && world) {
      dice.forEach(d => {
        if (d.mesh) {
          if (Array.isArray(d.mesh.material)) {
            d.mesh.material.forEach(m => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          } else if (d.mesh.material) {
            d.mesh.material.dispose();
          }
          if (d.mesh.geometry) d.mesh.geometry.dispose();
          scene.remove(d.mesh);
        }
        if (d.body) world.removeBody(d.body);
      });
    }
    dice = [];
    
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    
    if (container) {
      container.innerHTML = '';
    }
    
    scene = null;
    camera = null;
    world = null;
    
    isRolling = false;
    hasSettled = false;
    finalTotal = 0;
  }
  
  function initScene() {
    if (!container) return;
    
    cleanup();
    
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    scene = new THREE.Scene();
    
    const aspect = width / height;
    const frustumSize = 15;
    camera = new THREE.OrthographicCamera(
      -frustumSize * aspect / 2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      100
    );
    camera.position.set(0, 20, 0);
    camera.lookAt(0, 0, 0);
    
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
    directionalLight.position.set(5, 20, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight2.position.set(-5, 15, -5);
    scene.add(directionalLight2);
    
    world = new CANNON.World();
    world.gravity.set(0, -50, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.solver.iterations = 20;  // Increased for better collision detection
    world.allowSleep = true;
    
    // Ground with high friction
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: new CANNON.Material({ friction: 0.95, restitution: 0.4 })  // Increased friction
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    groundBody.position.y = -3;
    world.addBody(groundBody);
    
    // Walls - thicker to prevent pass-through
    const wallThickness = 3;  // Increased from 1
    const wallHeight = 20;    // Increased
    const halfWidth = (frustumSize * aspect) / 2;
    const halfDepth = frustumSize / 2;
    
    const wallMaterial = new CANNON.Material({ friction: 0.3, restitution: 0.7 });
    
    const leftWall = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(wallThickness, wallHeight, halfDepth + 10)), material: wallMaterial });
    leftWall.position.set(-halfWidth - wallThickness, 0, 0);
    world.addBody(leftWall);
    
    const rightWall = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(wallThickness, wallHeight, halfDepth + 10)), material: wallMaterial });
    rightWall.position.set(halfWidth + wallThickness, 0, 0);
    world.addBody(rightWall);
    
    const frontWall = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(halfWidth + 10, wallHeight, wallThickness)), material: wallMaterial });
    frontWall.position.set(0, 0, halfDepth + wallThickness);
    world.addBody(frontWall);
    
    const backWall = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(halfWidth + 10, wallHeight, wallThickness)), material: wallMaterial });
    backWall.position.set(0, 0, -halfDepth - wallThickness);
    world.addBody(backWall);
  }
  
  function throwDice() {
    if (!scene || !world) return;
    
    dice.forEach(d => {
      if (d.mesh) {
        if (Array.isArray(d.mesh.material)) {
          d.mesh.material.forEach(m => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        } else if (d.mesh.material) {
          d.mesh.material.dispose();
        }
        if (d.mesh.geometry) d.mesh.geometry.dispose();
        scene.remove(d.mesh);
      }
      if (d.body) world.removeBody(d.body);
    });
    dice = [];
    
    hasSettled = false;
    isRolling = true;
    finalTotal = 0;
    
    if (settleCheckInterval) clearInterval(settleCheckInterval);
    if (forceSettleTimeout) clearTimeout(forceSettleTimeout);
    
    initAudio();
    
    let totalDice = 0;
    diceToRoll.forEach(d => totalDice += d.count);
    
    const spreadX = Math.max(14, totalDice * 4);
    const spreadZ = 10;
    
    diceToRoll.forEach(({ type, count }) => {
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * spreadX;
        const y = 12 + Math.random() * 8;
        const z = (Math.random() - 0.5) * spreadZ;
        
        const die = createDie(type, new THREE.Vector3(x, y, z));
        
        // Strong throw in random direction - INCREASED
        const throwAngle = Math.random() * Math.PI * 2;
        const throwForce = 35 + Math.random() * 35;
        die.body.velocity.set(
          Math.cos(throwAngle) * throwForce,
          -15 - Math.random() * 15,
          Math.sin(throwAngle) * throwForce
        );
        
        // Spin - INCREASED
        die.body.angularVelocity.set(
          (Math.random() - 0.5) * 50,
          (Math.random() - 0.5) * 50,
          (Math.random() - 0.5) * 50
        );
        
        scene.add(die.mesh);
        world.addBody(die.body);
        dice.push(die);
      }
    });
    
    settleCheckInterval = setInterval(checkIfSettled, 100);
    forceSettleTimeout = setTimeout(forceSettle, 4000);
  }
  
  function checkIfSettled() {
    if (dice.length === 0 || hasSettled) return;
    
    const threshold = 0.3;
    const allSettled = dice.every(die => {
      const vel = die.body.velocity;
      const angVel = die.body.angularVelocity;
      const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
      const angSpeed = Math.sqrt(angVel.x * angVel.x + angVel.y * angVel.y + angVel.z * angVel.z);
      return speed < threshold && angSpeed < threshold;
    });
    
    if (allSettled) {
      finishRoll();
    }
  }
  
  function forceSettle() {
    if (hasSettled) return;
    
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
    
    if (settleCheckInterval) {
      clearInterval(settleCheckInterval);
      settleCheckInterval = null;
    }
    if (forceSettleTimeout) {
      clearTimeout(forceSettleTimeout);
      forceSettleTimeout = null;
    }
    
    // Read actual face values from physics orientation
    const results = dice.map(die => ({
      type: die.type,
      value: getTopFaceValue(die)
    }));
    
    const total = results.reduce((sum, r) => sum + r.value, 0) + modifier;
    finalTotal = total;
    
    dispatch('result', { dice: results, total, modifier });
  }
  
  function animate() {
    animationId = requestAnimationFrame(animate);
    
    if (world && isRolling && dice.length > 0) {
      // Use substeps for better collision detection
      world.step(1/60, 1/60, 3);
      
      dice.forEach(die => {
        // Clamp position to prevent escape
        const maxX = 15;
        const maxZ = 10;
        if (Math.abs(die.body.position.x) > maxX) {
          die.body.position.x = Math.sign(die.body.position.x) * maxX;
          die.body.velocity.x *= -0.5;
        }
        if (Math.abs(die.body.position.z) > maxZ) {
          die.body.position.z = Math.sign(die.body.position.z) * maxZ;
          die.body.velocity.z *= -0.5;
        }
        if (die.body.position.y < -5) {
          die.body.position.y = 5;
          die.body.velocity.y = 0;
        }
        
        die.mesh.position.copy(die.body.position);
        die.mesh.quaternion.copy(die.body.quaternion);
      });
    }
    
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }
  
  function onResize() {
    if (!camera || !renderer) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    const frustumSize = 15;
    
    camera.left = -frustumSize * aspect / 2;
    camera.right = frustumSize * aspect / 2;
    camera.top = frustumSize / 2;
    camera.bottom = -frustumSize / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }
  
  function close() {
    cleanup();
    dispatch('close');
  }
  
  function reroll() {
    throwDice();
  }
  
  onMount(() => {
    window.addEventListener('resize', onResize);
  });
  
  onDestroy(() => {
    cleanup();
    window.removeEventListener('resize', onResize);
  });
  
  $: if (visible && container) {
    initScene();
    animate();
    setTimeout(() => throwDice(), 50);
  }
  
  $: if (!visible) {
    cleanup();
  }
</script>

{#if visible}
  <div class="dice-overlay" on:click={close} on:keydown={(e) => e.key === 'Escape' && close()} role="button" tabindex="0">
    <div class="dice-container" bind:this={container} on:click|stopPropagation></div>
    
    {#if hasSettled}
      <div class="results-overlay" on:click|stopPropagation>
        {#if modifier !== 0}
          <span class="modifier">{modifier > 0 ? '+' : ''}{modifier}</span>
        {/if}
        <span class="total">{finalTotal}</span>
        <button class="reroll-btn" on:click|stopPropagation={reroll}>Roll Again</button>
        <button class="close-btn" on:click={close}>Close</button>
      </div>
    {/if}
    
    {#if isRolling}
      <div class="rolling-text">Rolling...</div>
    {/if}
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
    background: rgba(0, 0, 0, 0.2);
  }
  
  .dice-container {
    width: 100%;
    height: 100%;
  }
  
  .dice-container :global(canvas) {
    display: block;
  }
  
  .results-overlay {
    position: absolute;
    bottom: 20%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 24px 32px;
    background: rgba(0, 0, 0, 0.85);
    border-radius: 16px;
    animation: fadeIn 0.3s ease-out;
  }
  
  @keyframes fadeIn {
    from { opacity: 0; transform: translateX(-50%) translateY(20px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  
  .modifier {
    font-size: 1.5rem;
    color: rgba(255, 255, 255, 0.7);
    font-weight: 500;
  }
  
  .total {
    font-size: 4rem;
    font-weight: 800;
    color: white;
    line-height: 1;
    text-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  }
  
  .reroll-btn, .close-btn {
    margin-top: 8px;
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
  
  .close-btn {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.7);
  }
  
  .close-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    color: white;
  }
  
  .rolling-text {
    position: absolute;
    top: 20%;
    left: 50%;
    transform: translateX(-50%);
    font-size: 2rem;
    font-weight: 700;
    color: white;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
    animation: pulse 0.5s ease-in-out infinite;
  }
  
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
</style>
