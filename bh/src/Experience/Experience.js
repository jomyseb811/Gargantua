import * as THREE from 'three'

import Time from './Utils/Time.js'
import Sizes from './Utils/Sizes.js'
import Debug from './Debug/Debug.js'

import Resources from './Resources.js'
import { Renderer } from './Render.js'
import { Camera } from './Camera.js'
import World from './World.js'

import assets from './assets.js'

// Using module-scoped instance instead of static property
let instance = null

export class Experience {
    #isInitialized = false
    #rafId = null
    #resizeObserver = null
    #cleanupCallbacks = []

    constructor(options = {}) {
        // Singleton pattern with better error handling
        if (instance) {
            console.warn('Experience already exists. Returning existing instance.')
            return instance
        }
        instance = this

        // Validate options
        if (!options.targetElement) {
            throw new Error('Experience requires a targetElement')
        }

        // Store options
        this.targetElement = options.targetElement

        // Initialize
        this.#initialize()
        
        // Bind methods
        this.update = this.update.bind(this)
        this.resize = this.resize.bind(this)

        // Store for cleanup
        this.#cleanupCallbacks.push(() => {
            instance = null
        })
    }

    async #initialize() {
        try {
            // Core utilities
            this.time = new Time()
            this.sizes = new Sizes()
            
            // Configuration
            this.#setConfig()
            
            // Debug system (optional)
            if (import.meta.env.DEV) {
                this.debug = new Debug()
            }

            // Three.js setup
            this.#setScenes()
            this.#setCamera()
            this.#setRenderer()
            
            // Resources with async loading
            this.resources = new Resources(assets)
            // Resources start loading automatically in constructor

            // World
            this.world = new World({
                scenes: this.scenes,
                resources: this.resources,
                debug: this.debug
            })

            // Event listeners
            this.#setupEventListeners()

            // Start animation loop
            this.update()

            this.#isInitialized = true
            console.log('Experience initialized successfully')

        } catch (error) {
            console.error('Failed to initialize Experience:', error)
            this.#cleanup()
            throw error
        }
    }

    #setConfig() {
        this.config = {
            pixelRatio: Math.min(Math.max(window.devicePixelRatio, 1), 2),
            ...this.#getDimensions()
        }
    }

    #getDimensions() {
        const boundings = this.targetElement.getBoundingClientRect()
        return {
            width: boundings.width,
            height: boundings.height || window.innerHeight
        }
    }

    #setScenes() {
        this.scenes = {
            space: new THREE.Scene(),
            distortion: new THREE.Scene(),
            overlay: new THREE.Scene()
        }

        // Optional: Add scene backgrounds
        this.scenes.space.background = new THREE.Color(0x000010)
        this.scenes.distortion.background = null
        this.scenes.overlay.background = null
    }

    #setCamera() {
        this.camera = new Camera({
            config: this.config,
            debug: this.debug,
            targetElement: this.targetElement,
            scenes: this.scenes
        })
    }

    #setRenderer() {
        this.renderer = new Renderer({
            config: this.config,
            scenes: this.scenes,
            camera: this.camera
        })

        // Add canvas to DOM
        this.targetElement.appendChild(this.renderer.instance.domElement)
        
        // Store cleanup callback
        this.#cleanupCallbacks.push(() => {
            this.targetElement.removeChild(this.renderer.instance.domElement)
        })
    }

    #setupEventListeners() {
        // Resize events
        this.sizes.on('resize', this.resize)
        
        // Performance monitoring (optional)
        if (import.meta.env.DEV) {
            window.addEventListener('keydown', (event) => {
                if (event.key === 'p' || event.key === 'P') {
                    this.togglePerformanceMonitor()
                }
            })
        }

        // ResizeObserver for container changes
        this.#resizeObserver = new ResizeObserver(() => {
            this.resize()
        })
        this.#resizeObserver.observe(this.targetElement)

        // Visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pause()
            } else {
                this.resume()
            }
        })

        // Store cleanup callbacks
        this.#cleanupCallbacks.push(() => {
            this.sizes.off('resize', this.resize)
            this.#resizeObserver?.disconnect()
        })
    }

    update() {
        if (!this.#isInitialized) return

        // Update time
        // Time updates automatically through tick()

        // Update components
        this.world?.update?.(this.time.delta)
        this.camera?.update?.(this.time.delta)
        this.renderer?.update?.(this.time.delta)

        // Debug stats (optional)
        if (this.debug?.stats) {
            this.debug.stats.update()
        }

        // Continue animation loop
        this.#rafId = requestAnimationFrame(this.update)
    }

    resize() {
        if (!this.#isInitialized) return

        // Update config
        Object.assign(this.config, this.#getDimensions())
        this.config.pixelRatio = Math.min(Math.max(window.devicePixelRatio, 1), 2)

        // Resize components
        this.camera?.resize?.()
        this.renderer?.resize?.()
        this.world?.resize?.()
    }

    // Control methods
    pause() {
        if (this.#rafId) {
            cancelAnimationFrame(this.#rafId)
            this.#rafId = null
        }
        this.time.pause?.()
        console.log('Experience paused')
    }

    resume() {
        if (!this.#rafId && this.#isInitialized) {
            this.time.play?.()
            this.update()
        }
        console.log('Experience resumed')
    }

    togglePerformanceMonitor() {
        if (!this.debug) return
        
        if (!this.debug.stats) {
            this.debug.addStats()
        } else {
            this.debug.removeStats()
        }
    }

    // Screenshot utility
    async captureScreenshot(format = 'image/png', quality = 1) {
        if (!this.renderer?.instance) return null
        
        return new Promise((resolve) => {
            this.renderer.instance.render(this.scenes.space, this.camera.instance)
            const dataURL = this.renderer.instance.domElement.toDataURL(format, quality)
            resolve(dataURL)
        })
    }

    // Cleanup
    async #cleanup() {
        // Stop animation loop
        if (this.#rafId) {
            cancelAnimationFrame(this.#rafId)
            this.#rafId = null
        }

        // Run cleanup callbacks in reverse order
        for (let i = this.#cleanupCallbacks.length - 1; i >= 0; i--) {
            try {
                await this.#cleanupCallbacks[i]?.()
            } catch (error) {
                console.error('Cleanup error:', error)
            }
        }

        // Destroy components
        await this.world?.destroy?.()
        await this.camera?.destroy?.()
        await this.renderer?.destroy?.()
        await this.resources?.destroy?.()
        await this.debug?.destroy?.()

        this.#isInitialized = false
        console.log('Experience destroyed')
    }

    async destroy() {
        await this.#cleanup()
    }

    // Static factory method
    static async create(options) {
        const experience = new Experience(options)
        // Wait for initialization
        while (!experience.#isInitialized) {
            await new Promise(resolve => setTimeout(resolve, 10))
        }
        return experience
    }

    // Get instance (safer than static property)
    static getInstance() {
        return instance
    }
}

// Export singleton getter
export const getExperience = () => Experience.getInstance()

// Export initialization helper
export const initExperience = async (targetElement, options = {}) => {
    return await Experience.create({ targetElement, ...options })
}

// Optional: Default export for backward compatibility
export default Experience