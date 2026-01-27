import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const DICE_TYPES = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
const DICE_SETS = ['wood', 'metallic', 'resin'];

/**
 * Material settings per dice set
 * Adjust roughness, metalness, and envMapIntensity per set
 */
const MATERIAL_SETTINGS = {
  wood: {
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.3
  },
  metallic: {
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.0
  },
  resin: {
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0
  }
};

// Cache for loaded assets
const modelCache = new Map();
const textureCache = new Map();
const collisionGeometryCache = new Map();

const gltfLoader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

/**
 * Create simple collision geometries for physics (much faster than complex model geometry)
 */
function createCollisionGeometry(diceType) {
  const cacheKey = diceType;
  if (collisionGeometryCache.has(cacheKey)) {
    return collisionGeometryCache.get(cacheKey).clone();
  }

  let geometry;
  const size = 1;

  switch (diceType) {
    case 'd4':
      geometry = new THREE.TetrahedronGeometry(size);
      break;
    case 'd6':
      geometry = new THREE.BoxGeometry(size, size, size);
      break;
    case 'd8':
      geometry = new THREE.OctahedronGeometry(size);
      break;
    case 'd10':
      geometry = new THREE.OctahedronGeometry(size);
      break;
    case 'd12':
      geometry = new THREE.DodecahedronGeometry(size);
      break;
    case 'd20':
      geometry = new THREE.IcosahedronGeometry(size);
      break;
    default:
      geometry = new THREE.BoxGeometry(size, size, size);
  }

  collisionGeometryCache.set(cacheKey, geometry);
  return geometry.clone();
}

/**
 * Get the base path for dice assets
 */
function getBasePath(setName) {
  return `/dice-sets/${setName}`;
}

/**
 * Load a single texture with proper settings
 */
async function loadTexture(setName, textureType, isSRGB = false) {
  const cacheKey = `${setName}/${textureType}`;
  
  if (textureCache.has(cacheKey)) {
    // Return the SAME texture, not a clone - textures can be shared
    return textureCache.get(cacheKey);
  }
  
  const textureNames = {
    baseColor: 'BaseColor.png',
    normal: 'Normal.png',
    roughness: 'Roughness.png',
    metallic: 'Metallic.png',
    ao: 'AO.png'
  };
  
  const path = `${getBasePath(setName)}/textures/${textureNames[textureType]}`;
  
  return new Promise((resolve, reject) => {
    textureLoader.load(
      path,
      (texture) => {
        if (isSRGB) {
          texture.colorSpace = THREE.SRGBColorSpace;
        } else {
          texture.colorSpace = THREE.LinearSRGBColorSpace;
        }
        
        texture.flipY = false;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        
        // Use LinearFilter without mipmaps for crisp textures at all zoom levels
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        
        textureCache.set(cacheKey, texture);
        resolve(texture);
      },
      undefined,
      (error) => {
        console.warn(`Failed to load texture ${path}:`, error);
        resolve(null);
      }
    );
  });
}

/**
 * Load all textures for a dice set
 */
async function loadTexturesForSet(setName) {
  const [baseColor, normal, roughness, metallic, ao] = await Promise.all([
    loadTexture(setName, 'baseColor', true),
    loadTexture(setName, 'normal', false),
    loadTexture(setName, 'roughness', false),
    loadTexture(setName, 'metallic', false),
    loadTexture(setName, 'ao', false)
  ]);
  
  return { baseColor, normal, roughness, metallic, ao };
}

/**
 * Load a single dice model
 */
function loadModel(setName, diceType) {
  const cacheKey = `${setName}/${diceType}`;
  
  if (modelCache.has(cacheKey)) {
    return Promise.resolve(modelCache.get(cacheKey));
  }
  
  const path = `${getBasePath(setName)}/models/${diceType}.glb`;
  
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      path,
      (gltf) => {
        const scene = gltf.scene;
        const geometry = createCollisionGeometry(diceType);
        
        const cached = { scene, geometry };
        modelCache.set(cacheKey, cached);
        resolve(cached);
      },
      undefined,
      (error) => {
        console.error(`Failed to load model ${path}:`, error);
        reject(error);
      }
    );
  });
}

/**
 * Create a PBR material with textures, with separate colors for dice body and numbers
 * Uses luminance threshold to detect numbers (dark areas) vs body (light areas)
 * 
 * IMPORTANT: textures are SHARED (not cloned) for performance - do not modify them
 */
function createPBRMaterial(textures, albedoColor = '#ffffff', numberColor = '#ffffff', setName = 'resin') {
  const settings = MATERIAL_SETTINGS[setName] || MATERIAL_SETTINGS.resin;
  
  // Create custom shader material that allows separate coloring
  // Textures are shared across all materials - this is safe and performant
  const material = new THREE.MeshStandardMaterial({
    map: textures.baseColor,
    normalMap: textures.normal,
    aoMap: textures.ao,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
    normalScale: new THREE.Vector2(1, 1)
  });
  
  // We need to modify the shader to handle separate colors
  material.onBeforeCompile = (shader) => {
    // Add uniforms for our custom colors
    shader.uniforms.diceBodyColor = { value: new THREE.Color(albedoColor) };
    shader.uniforms.diceNumberColor = { value: new THREE.Color(numberColor) };
    
    // Inject our color logic into the fragment shader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      
      // Calculate luminance of the base texture
      float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      
      // Use smoothstep for anti-aliased transition between numbers and body
      // Lower threshold so only truly dark pixels are treated as numbers
      float numberMask = 1.0 - smoothstep(0.15, 0.25, lum);
      
      // Body color at 85% strength, keeping some texture detail
      vec3 bodyWithTexture = mix(diffuseColor.rgb, diceBodyColor, 0.95);
      
      // Apply colors: numbers get number color, body gets tinted body color
      diffuseColor.rgb = mix(bodyWithTexture, diceNumberColor, numberMask);
      `
    );
    
    // Declare the uniforms
    shader.fragmentShader = 'uniform vec3 diceBodyColor;\nuniform vec3 diceNumberColor;\n' + shader.fragmentShader;
  };
  
  return material;
}

/**
 * Main dice asset manager class
 */
class DiceAssetManager {
  constructor() {
    this.currentSet = null;
    this.textures = null;
    this.models = {};
    this.loading = false;
    this.loadPromise = null;
  }
  
  /**
   * Load a dice set (with caching)
   */
  async loadSet(setName) {
    if (!DICE_SETS.includes(setName)) {
      console.warn(`Invalid dice set: ${setName}, defaulting to 'wood'`);
      setName = 'wood';
    }
    
    if (this.currentSet === setName && Object.keys(this.models).length === DICE_TYPES.length) {
      return;
    }
    
    if (this.loading && this.loadPromise && this._loadingSet === setName) {
      await this.loadPromise;
      return;
    }
    
    this.loading = true;
    this._loadingSet = setName;
    
    this.loadPromise = (async () => {
      try {
        this.textures = await loadTexturesForSet(setName);
        
        const modelPromises = DICE_TYPES.map(async (type) => {
          try {
            const model = await loadModel(setName, type);
            return [type, model];
          } catch (e) {
            console.error(`Failed to load ${type} for ${setName}:`, e);
            return [type, null];
          }
        });
        
        const results = await Promise.all(modelPromises);
        this.models = Object.fromEntries(results.filter(([, m]) => m));
        this.currentSet = setName;
      } catch (e) {
        console.error(`Failed to load dice set ${setName}:`, e);
        throw e;
      } finally {
        this.loading = false;
        this._loadingSet = null;
      }
    })();
    
    await this.loadPromise;
  }
  
  /**
   * Check if a set is loaded
   */
  isLoaded(setName = null) {
    const checkSet = setName || this.currentSet;
    return this.currentSet === checkSet && 
           Object.keys(this.models).length === DICE_TYPES.length;
  }
  
  /**
   * Get a clone of a specific dice type with materials applied
   * @param {string} diceType - Type of die (d4, d6, etc.)
   * @param {string} albedoColor - Color tint for the dice body
   * @param {string} numberColor - Color for the numbers (white or black)
   */
  getDice(diceType, albedoColor = '#ffffff', numberColor = '#ffffff') {
    const model = this.models[diceType];
    if (!model) {
      console.error(`Model not found for ${diceType}`);
      return null;
    }
    
    const clone = model.scene.clone(true);
    
    clone.traverse((child) => {
      if (child.isMesh) {
        // IMPORTANT: Share textures instead of cloning them!
        // Cloning textures for every die causes massive GPU upload delays
        // Textures can be safely shared - only the material uniforms differ
        child.material = createPBRMaterial(this.textures, albedoColor, numberColor, this.currentSet);
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
        child.geometry.computeBoundingSphere();
        
        if (child.geometry && !child.geometry.attributes.uv2 && child.geometry.attributes.uv) {
          child.geometry.setAttribute('uv2', child.geometry.attributes.uv.clone());
        }
      }
    });
    
    return clone;
  }
  
  /**
   * Get geometry for physics collider
   */
  getGeometry(diceType) {
    return createCollisionGeometry(diceType);
  }
  
  /**
   * Get face data (normals and positions) for value detection
   */
  getFaceData(diceType) {
    const geometry = this.getGeometry(diceType);
    if (!geometry) return [];
    
    let geo = geometry;
    if (geo.index) {
      geo = geo.toNonIndexed();
    }
    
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
      
      const center = new THREE.Vector3()
        .add(v0).add(v1).add(v2)
        .divideScalar(3);
      
      faceData.push({ normal, center, faceIndex: i });
    }
    
    return faceData;
  }
  
  /**
   * Clear cache
   */
  clearCache(setName = null) {
    if (setName) {
      DICE_TYPES.forEach(type => {
        modelCache.delete(`${setName}/${type}`);
      });
      ['baseColor', 'normal', 'roughness', 'metallic', 'ao'].forEach(tex => {
        const cached = textureCache.get(`${setName}/${tex}`);
        if (cached) cached.dispose();
        textureCache.delete(`${setName}/${tex}`);
      });
      
      if (setName === this.currentSet) {
        this.models = {};
        this.textures = null;
        this.currentSet = null;
      }
    } else {
      modelCache.clear();
      textureCache.forEach(tex => tex.dispose());
      textureCache.clear();
      collisionGeometryCache.clear();
      this.models = {};
      this.textures = null;
      this.currentSet = null;
    }
  }
}

// Export singleton instance
export const diceAssetManager = new DiceAssetManager();

// Export constants
export { DICE_TYPES, DICE_SETS };
