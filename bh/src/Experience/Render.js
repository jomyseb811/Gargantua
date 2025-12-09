import * as THREE from 'three'
import { Experience } from './Experience.js'
import FinalMaterial from './Materials/FinalMaterial.js'

export class Renderer {
    #isPaused = false

    constructor() {
        const exp = Experience.getInstance()
        this.config = exp.config
        this.debug = exp.debug
        this.scenes = exp.scenes
        this.camera = exp.camera
        
        this.#init()
        this.debug?.active && this.#setupDebug()
    }

    #init() {
        // Renderer
        this.instance = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        })
        
        Object.assign(this.instance.domElement.style, {
            position: 'absolute', top: '0', left: '0',
            width: '100%', height: '100%'
        })
        
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(this.config.pixelRatio)
        this.instance.setClearColor(0x000000)
        this.instance.outputColorSpace = THREE.SRGBColorSpace
        this.instance.shadowMap.enabled = true

        // Composition
        this.#setupComposition()
    }

    #setupComposition() {
        // Space RT
        this.spaceRT = new THREE.WebGLRenderTarget(
            this.config.width * 2, this.config.height * 2,
            { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }
        )
        
        // Distortion RT  
        this.distortionRT = new THREE.WebGLRenderTarget(
            this.config.width * 0.5, this.config.height * 0.5,
            { format: THREE.RedFormat, type: THREE.FloatType }
        )
        
        // Final pass
        this.finalMaterial = FinalMaterial
        this.finalMaterial.uniforms.uSpaceTexture = { value: this.spaceRT.texture }
        this.finalMaterial.uniforms.uDistortionTexture = { value: this.distortionRT.texture }
        
        this.quad = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 2),
            this.finalMaterial
        )
        
        this.compositionScene = new THREE.Scene()
        this.compositionScene.add(this.quad)
        this.compositionCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    }

    #setupDebug() {
        const folder = this.debug.ui.getFolder('renderer') || this.debug.ui.addFolder('renderer')
        folder.addColor(this, 'clearColor').onChange(c => this.instance.setClearColor(c))
        folder.add(this.instance, 'toneMappingExposure', 0, 5, 0.01)
    }

    update() {
        if (this.#isPaused) return
        
        // Space pass
        this.instance.setRenderTarget(this.spaceRT)
        this.instance.render(this.scenes.space, this.camera.instance)
        
        // Distortion pass
        this.instance.setRenderTarget(this.distortionRT)
        this.instance.render(this.scenes.distortion, this.camera.instance)
        
        // Final pass
        this.instance.setRenderTarget(null)
        this.instance.render(this.compositionScene, this.compositionCamera)
        
        // Overlay
        this.instance.autoClear = false
        this.instance.render(this.scenes.overlay, this.camera.instance)
        this.instance.autoClear = true
    }

    resize() {
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(this.config.pixelRatio)
        this.spaceRT.setSize(this.config.width * 2, this.config.height * 2)
        this.distortionRT.setSize(this.config.width * 0.5, this.config.height * 0.5)
    }

    dispose() {
        this.instance.dispose()
        this.spaceRT.dispose()
        this.distortionRT.dispose()
        this.finalMaterial.dispose()
        this.quad.geometry.dispose()
    }
}

export default Renderer