import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// Using dependency injection instead of Experience singleton
export class Camera {
    #instance // Private field
    #modes = {} // Private field
    #orbitControls
    #currentMode = 'debug'

    // Destructure config for cleaner access
    constructor({ 
        config, 
        debug, 
        time, 
        sizes, 
        targetElement, 
        scene,
        onResize,
        onUpdate
    } = {}) {
        
        // Store dependencies
        this.config = config
        this.debug = debug
        this.time = time
        this.sizes = sizes
        this.targetElement = targetElement
        this.scene = scene

        // Event callbacks (optional)
        this.onResize = onResize
        this.onUpdate = onUpdate

        // Initialize
        this.#createInstance()
        this.#setupModes()
        this.#setupEventListeners()
        
        // Optional debug setup
        if (debug?.active) {
            this.#setupDebug()
        }
    }

    #createInstance() {
        // Create camera with destructured config
        const { width, height } = this.config
        this.#instance = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
        this.#instance.rotation.reorder('YXZ')
        
        // Add to scene
        this.scene?.add(this.#instance)
    }

    #setupModes() {
        // Using Map for modes instead of object (more appropriate for collection)
        this.#modes = new Map()

        // Default mode
        const defaultCamera = this.#instance.clone()
        defaultCamera.rotation.reorder('YXZ')
        this.#modes.set('default', { instance: defaultCamera })

        // Debug mode
        const debugCamera = this.#instance.clone()
        debugCamera.rotation.reorder('YXZ')
        debugCamera.position.set(5, 2, 5)

        // Orbit controls with optional chaining
        this.#orbitControls = new OrbitControls(debugCamera, this.targetElement)
        Object.assign(this.#orbitControls, {
            enabled: this.#currentMode === 'debug',
            screenSpacePanning: true,
            enableKeys: false,
            zoomSpeed: 0.25,
            enableDamping: true
        })
        this.#orbitControls.update()

        this.#modes.set('debug', { 
            instance: debugCamera, 
            orbitControls: this.#orbitControls 
        })
    }

    #setupEventListeners() {
        // Resize handler
        window.addEventListener('resize', () => this.resize())
        
        // Optional: Animation frame loop
        if (this.onUpdate) {
            const animate = () => {
                this.update()
                this.onUpdate?.()
                requestAnimationFrame(animate)
            }
            animate()
        }
    }

    #setupDebug() {
        const folder = this.debug.ui.getFolder('camera')
        
        folder.add(this, 'mode', ['debug', 'default'])
            .onChange((mode) => {
                this.mode = mode
                this.#orbitControls.enabled = mode === 'debug'
            })
    }

    // Getter for instance (read-only access)
    get instance() {
        return this.#instance
    }

    // Getter/Setter for mode with validation
    get mode() {
        return this.#currentMode
    }

    set mode(value) {
        if (this.#modes.has(value)) {
            this.#currentMode = value
            
            // Toggle orbit controls
            if (this.#orbitControls) {
                this.#orbitControls.enabled = value === 'debug'
            }
        } else {
            console.warn(`Camera mode "${value}" not found. Available: ${[...this.#modes.keys()]}`)
        }
    }

    // Get available modes
    get availableModes() {
        return [...this.#modes.keys()]
    }

    resize() {
        const { width, height } = this.config
        
        // Update all cameras
        const updateCamera = (camera) => {
            camera.aspect = width / height
            camera.updateProjectionMatrix()
        }

        updateCamera(this.#instance)
        
        for (const [, { instance }] of this.#modes) {
            updateCamera(instance)
        }

        // Optional callback
        this.onResize?.()
    }

    update() {
        const currentMode = this.#modes.get(this.#currentMode)
        
        if (!currentMode) return

        // Update orbit controls for debug mode
        if (this.#currentMode === 'debug' && currentMode.orbitControls) {
            currentMode.orbitControls.update()
        }

        // Apply transformation matrix
        const source = currentMode.instance
        source.updateWorldMatrix(true, false)

        // Reset and apply source transformation
        this.#instance.position.set(0, 0, 0)
        this.#instance.quaternion.set(0, 0, 0, 1) // Note: (0,0,0,0) is invalid quaternion!
        this.#instance.scale.set(1, 1, 1)
        this.#instance.applyMatrix4(source.matrixWorld)
        this.#instance.scale.set(1, 1, 1) // Maintain uniform scale
    }

    // Cleanup with async support
    async destroy() {
        // Remove event listeners
        window.removeEventListener('resize', () => this.resize())
        
        // Dispose orbit controls
        if (this.#orbitControls) {
            this.#orbitControls.dispose()
        }

        // Remove from scene
        this.scene?.remove(this.#instance)

        // Clear references
        this.#modes.clear()
        
        // Optional: Wait for cleanup tasks
        await Promise.resolve()
        
        console.log('Camera destroyed')
    }

    // Utility method for screenshots
    async captureScreenshot(renderer, mimeType = 'image/png') {
        return new Promise((resolve) => {
            renderer.render(this.scene, this.#instance)
            resolve(renderer.domElement.toDataURL(mimeType))
        })
    }
}

// Optional: Factory function for simpler creation
export const createCamera = (options) => {
    return new Camera(options)
}