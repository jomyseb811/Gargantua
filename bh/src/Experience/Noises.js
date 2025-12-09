import * as THREE from 'three'
import { Experience } from './Experience.js'
import NoisesMaterial from './Materials/NoisesMaterial.js'

export class Noises {
    static #instance = null
    #renderTargets = new Map() // Cache for reuse
    
    constructor() {
        // Singleton with better pattern
        if (Noises.#instance) {
            console.warn('Noises already exists. Returning existing instance.')
            return Noises.#instance
        }
        Noises.#instance = this

        // Get dependencies
        const experience = Experience.getInstance?.() || new Experience()
        this.renderer = experience.renderer
        this.scenes = experience.scenes
        
        // Initialize
        this.#init()
    }

    #init() {
        // Orthographic camera for full-screen quad
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
        
        // Scene for rendering noise
        this.scene = new THREE.Scene()
        
        // Custom material
        this.material = NoisesMaterial
        
        // Full-screen quad
        this.quad = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 2),
            this.material
        )
        this.quad.frustumCulled = false
        this.scene.add(this.quad)

        // Optional debug visualization
        if (import.meta.env.DEV) {
            this.#setupDebug()
        }
    }

    #setupDebug() {
        // Create debug planes to visualize noise textures
        this.debugPlanes = []
        const positions = [
            [-1, 5 + 1, 0],  // Top-left
            [1, 5 + 1, 0],   // Top-right
            [-1, 5 - 1, 0],  // Bottom-left
            [1, 5 - 1, 0]    // Bottom-right
        ]

        positions.forEach((position, index) => {
            const plane = new THREE.Mesh(
                new THREE.PlaneGeometry(1, 1),
                new THREE.MeshBasicMaterial({
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.8
                })
            )
            plane.position.set(...position)
            plane.scale.set(2, 2, 2)
            
            // Add to scene
            this.scenes?.space?.add(plane)
            this.debugPlanes.push(plane)

            // Label for debug
            if (index === 0) {
                plane.userData.label = 'Noise Texture Preview'
            }
        })
    }

    /**
     * Generate a noise texture
     * @param {Object} options - Generation options
     * @param {number} options.width - Texture width (default: 512)
     * @param {number} options.height - Texture height (default: 512)
     * @param {Object} options.params - Custom material parameters
     * @param {boolean} options.cache - Cache the result (default: true)
     * @returns {THREE.Texture} Generated noise texture
     */
    generate(options = {}) {
        const {
            width = 512,
            height = 512,
            params = {},
            cache = true
        } = options

        // Check cache first
        const cacheKey = `${width}x${height}_${JSON.stringify(params)}`
        if (cache && this.#renderTargets.has(cacheKey)) {
            return this.#renderTargets.get(cacheKey).texture
        }

        // Update material parameters if provided
        if (params && this.material.uniforms) {
            Object.entries(params).forEach(([key, value]) => {
                if (this.material.uniforms[key]) {
                    this.material.uniforms[key].value = value
                }
            })
            this.material.needsUpdate = true
        }

        // Create render target
        const renderTarget = new THREE.WebGLRenderTarget(width, height, {
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            wrapS: THREE.RepeatWrapping,
            wrapT: THREE.RepeatWrapping,
            format: THREE.RGBAFormat,
            type: THREE.FloatType, // For HDR noise
            generateMipmaps: false,
            encoding: THREE.LinearEncoding
        })

        // Save previous render target
        const previousRenderTarget = this.renderer.instance.getRenderTarget()
        const previousAutoClear = this.renderer.instance.autoClear

        // Render to texture
        this.renderer.instance.setRenderTarget(renderTarget)
        this.renderer.instance.autoClear = true
        this.renderer.instance.clear()
        this.renderer.instance.render(this.scene, this.camera)
        
        // Restore previous state
        this.renderer.instance.setRenderTarget(previousRenderTarget)
        this.renderer.instance.autoClear = previousAutoClear

        // Update debug planes
        if (this.debugPlanes?.length > 0) {
            const texture = renderTarget.texture.clone()
            texture.needsUpdate = true
            
            this.debugPlanes.forEach((plane, index) => {
                if (plane.material) {
                    plane.material.map = texture
                    plane.material.needsUpdate = true
                }
            })
        }

        // Cache result
        if (cache) {
            this.#renderTargets.set(cacheKey, renderTarget)
        }

        return renderTarget.texture
    }

    /**
     * Generate multiple noise textures at once
     * @param {Array} configs - Array of generation configs
     * @returns {Array} Array of generated textures
     */
    generateBatch(configs) {
        return configs.map(config => this.generate(config))
    }

    /**
     * Generate animated noise (for video/effects)
     * @param {Object} options - Animation options
     * @param {number} options.frames - Number of frames
     * @param {Function} options.onProgress - Progress callback
     * @returns {Array} Array of frame textures
     */
    async generateAnimation(options = {}) {
        const {
            frames = 60,
            width = 512,
            height = 512,
            onProgress
        } = options

        const textures = []
        
        for (let frame = 0; frame < frames; frame++) {
            // Update time uniform for animation
            if (this.material.uniforms?.uTime) {
                this.material.uniforms.uTime.value = frame / frames
            }

            // Generate texture for this frame
            const texture = this.generate({
                width,
                height,
                params: { frame },
                cache: false
            })
            
            textures.push(texture)

            // Progress callback
            if (onProgress) {
                onProgress(frame + 1, frames)
            }

            // Yield to prevent blocking
            if (frame % 10 === 0) {
                await new Promise(resolve => setTimeout(resolve, 0))
            }
        }

        return textures
    }

    /**
     * Create a noise texture with specific parameters
     * @param {Object} params - Noise parameters
     * @returns {THREE.DataTexture} Precomputed noise texture
     */
    createDataTexture(params = {}) {
        const {
            width = 256,
            height = 256,
            scale = 5.0,
            octaves = 4,
            persistence = 0.5,
            lacunarity = 2.0,
            seed = Math.random()
        } = params

        const size = width * height
        const data = new Float32Array(size * 4)

        // Simple Perlin-like noise generation in JS
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let amplitude = 1
                let frequency = 1
                let noiseValue = 0
                let maxValue = 0

                for (let o = 0; o < octaves; o++) {
                    const nx = x / width * scale * frequency + seed
                    const ny = y / height * scale * frequency + seed
                    
                    // Simple pseudo-random noise (replace with proper noise function)
                    const value = Math.sin(nx) * Math.cos(ny)
                    
                    noiseValue += value * amplitude
                    maxValue += amplitude
                    
                    amplitude *= persistence
                    frequency *= lacunarity
                }

                noiseValue /= maxValue
                
                const index = (y * width + x) * 4
                data[index] = noiseValue
                data[index + 1] = noiseValue
                data[index + 2] = noiseValue
                data[index + 3] = 1.0
            }
        }

        return new THREE.DataTexture(
            data,
            width,
            height,
            THREE.RGBAFormat,
            THREE.FloatType
        )
    }

    /**
     * Clear cached textures
     */
    clearCache() {
        this.#renderTargets.forEach(renderTarget => {
            renderTarget.dispose()
        })
        this.#renderTargets.clear()
    }

    /**
     * Update debug visualization
     * @param {boolean} visible - Show/hide debug planes
     */
    setDebugVisible(visible) {
        if (this.debugPlanes) {
            this.debugPlanes.forEach(plane => {
                plane.visible = visible
            })
        }
    }

    /**
     * Dispose of resources
     */
    dispose() {
        this.clearCache()
        
        if (this.quad?.geometry) {
            this.quad.geometry.dispose()
        }
        
        if (this.material) {
            this.material.dispose?.()
        }
        
        if (this.debugPlanes) {
            this.debugPlanes.forEach(plane => {
                if (plane.geometry) plane.geometry.dispose()
                if (plane.material) plane.material.dispose()
                this.scenes?.space?.remove(plane)
            })
            this.debugPlanes = null
        }

        Noises.#instance = null
    }

    /**
     * Get singleton instance
     */
    static getInstance() {
        if (!Noises.#instance) {
            Noises.#instance = new Noises()
        }
        return Noises.#instance
    }

    /**
     * Quick static method for one-off noise generation
     */
    static createNoise(options = {}) {
        const instance = Noises.getInstance()
        return instance.generate(options)
    }
}

// Default export for backward compatibility
export default Noises