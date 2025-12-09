import * as THREE from 'three'
import { Experience } from './Experience.js' // Assuming named export

export class Cupola {
    #model = null
    #group = null
    #mixer = null
    #clipActions = new Map()

    // Destructure dependencies for cleaner code
    constructor({
        config,
        debug,
        resources,
        scene,
        animations = []
    } = {}) {
        // Validate required resources
        if (!resources?.items?.cupolaModel) {
            throw new Error('Cupola model not found in resources')
        }

        // Store references
        this.config = config
        this.debug = debug
        this.resources = resources
        this.scene = scene

        // Initialize
        this.#setupModel()
        this.#setupAnimations(animations)
        
        // Optional debug
        if (debug?.active) {
            this.#setupDebug()
        }
    }

    #setupModel() {
        // Clone the model to avoid mutating the original
        this.#model = this.resources.items.cupolaModel.scene.clone()
        
        // Traverse and configure all meshes
        this.#model.traverse((child) => {
            if (child.isMesh) {
                // Modern way to check for Mesh
                child.castShadow = true
                child.receiveShadow = true
                
                // Optional: Enable GPU instancing if many instances
                if (child.geometry && !child.geometry.attributes.instanceMatrix) {
                    child.frustumCulled = true
                }
            }
        })

        // Create group and add model
        this.#group = new THREE.Group()
        this.#group.add(this.#model)

        // Add to scene if provided
        if (this.scene) {
            this.scene.add(this.#group)
        }

        console.log('Cupola model loaded:', this.#model)
    }

    #setupAnimations(animations) {
        if (!this.#model?.animations?.length && !animations?.length) return

        // Create animation mixer
        this.#mixer = new THREE.AnimationMixer(this.#model)

        // Load model animations
        if (this.#model.animations?.length) {
            this.#model.animations.forEach((clip) => {
                const action = this.#mixer.clipAction(clip)
                this.#clipActions.set(clip.name, action)
            })
        }

        // Load external animations
        animations.forEach((animation) => {
            const action = this.#mixer.clipAction(animation.clip)
            if (animation.name) {
                this.#clipActions.set(animation.name, action)
            }
        })
    }

    #setupDebug() {
        if (!this.debug?.ui) return

        const folder = this.debug.ui.getFolder('cupola') || 
                      this.debug.ui.addFolder('cupola')
        
        // Position controls
        const positionFolder = folder.addFolder('position')
        positionFolder.add(this.#group.position, 'x', -10, 10, 0.1).name('X')
        positionFolder.add(this.#group.position, 'y', -10, 10, 0.1).name('Y')
        positionFolder.add(this.#group.position, 'z', -10, 10, 0.1).name('Z')

        // Rotation controls
        const rotationFolder = folder.addFolder('rotation')
        rotationFolder.add(this.#group.rotation, 'x', -Math.PI, Math.PI, 0.01).name('X')
        rotationFolder.add(this.#group.rotation, 'y', -Math.PI, Math.PI, 0.01).name('Y')
        rotationFolder.add(this.#group.rotation, 'z', -Math.PI, Math.PI, 0.01).name('Z')

        // Scale controls
        const scaleFolder = folder.addFolder('scale')
        scaleFolder.add(this.#group.scale, 'x', 0.1, 5, 0.1).name('X')
        scaleFolder.add(this.#group.scale, 'y', 0.1, 5, 0.1).name('Y')
        scaleFolder.add(this.#group.scale, 'z', 0.1, 5, 0.1).name('Z')

        // Animation controls
        if (this.#clipActions.size > 0) {
            const animationFolder = folder.addFolder('animations')
            
            this.#clipActions.forEach((action, name) => {
                const actionController = {
                    play: () => action.play(),
                    stop: () => action.stop(),
                    reset: () => action.reset(),
                    isPlaying: () => action.isRunning()
                }
                
                const actionUI = animationFolder.addFolder(name)
                actionUI.add(actionController, 'play').name('Play')
                actionUI.add(actionController, 'stop').name('Stop')
                actionUI.add(actionController, 'reset').name('Reset')
                actionUI.add(action, 'time', 0, action.getClip().duration, 0.01).name('Time')
                actionUI.add(action, 'timeScale', 0, 2, 0.1).name('Speed')
            })
        }
    }

    // Getter for the group
    get group() {
        return this.#group
    }

    // Getter for the model
    get model() {
        return this.#model
    }

    // Animation controls
    playAnimation(name) {
        const action = this.#clipActions.get(name)
        if (action) {
            action.reset().play()
            return true
        }
        console.warn(`Animation "${name}" not found`)
        return false
    }

    stopAnimation(name) {
        const action = this.#clipActions.get(name)
        action?.stop()
    }

    setAnimationSpeed(name, speed) {
        const action = this.#clipActions.get(name)
        if (action) {
            action.timeScale = speed
            return true
        }
        return false
    }

    update(deltaTime) {
        // Update animations if mixer exists
        if (this.#mixer) {
            this.#mixer.update(deltaTime || 0.016) // Default to 60fps
        }

        // Note: Original code had "this.cupola.update()" which was wrong
        // There's no "cupola" property in Cupola class
        // If you need to update something specific, add it here
    }

    setPosition(x, y, z) {
        this.#group.position.set(x, y, z)
    }

    setRotation(x, y, z) {
        this.#group.rotation.set(x, y, z)
    }

    setScale(x, y, z) {
        this.#group.scale.set(x, y, z)
    }

    // Raycasting helper
    raycast(raycaster) {
        const intersects = []
        this.#model.traverse((child) => {
            if (child.isMesh) {
                const childIntersects = raycaster.intersectObject(child, true)
                intersects.push(...childIntersects)
            }
        })
        return intersects
    }

    async destroy() {
        // Stop animations
        if (this.#mixer) {
            this.#mixer.stopAllAction()
            this.#mixer.uncacheRoot(this.#model)
        }

        // Remove from scene
        if (this.scene && this.#group) {
            this.scene.remove(this.#group)
        }

        // Dispose materials and geometries
        this.#model?.traverse((child) => {
            if (child.isMesh) {
                child.geometry?.dispose()
                
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(material => material.dispose())
                    } else {
                        child.material.dispose()
                    }
                }
            }
        })

        // Clear references
        this.#clipActions.clear()
        this.#model = null
        this.#group = null
        this.#mixer = null

        console.log('Cupola destroyed')
    }
}

// Factory function for easier creation
export const createCupola = (options) => {
    return new Cupola(options)
}

// Quick initialization helper
export const initializeCupola = async (experience) => {
    // Wait for resources to load if needed
    if (experience.resources?.loading) {
        await experience.resources.loading
    }
    
    return new Cupola({
        config: experience.config,
        debug: experience.debug,
        resources: experience.resources,
        scene: experience.scenes?.space
    })
}