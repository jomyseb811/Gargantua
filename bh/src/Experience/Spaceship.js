import * as THREE from 'three'
import Experience from './Experience.js'
import Cupola from './Cupola.js'

export default class Spaceship {
    constructor() {
        const exp = new Experience()
        this.debug = exp.debug
        this.scenes = exp.scenes
        this.sizes = exp.sizes
        this.time = exp.time
        this.camera = exp.camera
        
        this.group = new THREE.Group()
        this.group.position.set(-1, 1, 0)
        this.group.scale.setScalar(0.1)
        this.scenes.overlay.add(this.group)
        
        this.cupola = new Cupola()
        this.group.add(this.cupola.group)
        
        this.group.add(new THREE.AmbientLight(0xb98aff, 0.05))
        
        this.setLight()
        this.setCursor()
        this.setView()
        this.debug?.active && this.setDebug()
    }
    
    setLight() {
        this.light = new THREE.DirectionalLight(0xb98aff, 5)
        this.light.castShadow = true
        this.light.shadow.camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1)
        this.light.shadow.mapSize.set(1024, 1024)
        this.light.shadow.bias = 0
        this.light.shadow.normalBias = 0.00252
        
        this.scenes.overlay.add(this.light, this.light.target)
    }
    
    setCursor() {
        this.cursor = { x: 0, y: 0, nx: 0, ny: 0 }
        window.addEventListener('mousemove', (e) => {
            this.cursor.x = e.clientX
            this.cursor.y = e.clientY
            this.cursor.nx = this.cursor.x / this.sizes.width - 0.5
            this.cursor.ny = this.cursor.y / this.sizes.height - 0.5
        })
    }
    
    setView() {
        this.view = {
            camera: this.camera.modes.default.instance.clone(),
            rotation: new THREE.Euler(),
            target: new THREE.Euler()
        }
        this.group.add(this.view.camera)
    }
    
    setDebug() {
        const folder = this.debug.ui.getFolder('spaceship/light')
        folder.addColor(this.light, 'color')
        folder.add(this.light, 'intensity', 0, 10)
        folder.add(this.light.shadow, 'bias', -0.005, 0.005, 0.00001)
        folder.add(this.light.shadow, 'normalBias', -0.005, 0.005, 0.00001)
        folder.add(this.light.target.position, 'x', -5, 5)
        folder.add(this.light.target.position, 'y', -5, 5)
        folder.add(this.light.target.position, 'z', -5, 5)
    }
    
    update() {
        // Head tracking
        this.view.target.x = -this.cursor.ny
        this.view.target.y = -this.cursor.nx
        this.view.rotation.x += (this.view.target.x - this.view.rotation.x) * this.time.delta * 2
        this.view.rotation.y += (this.view.target.y - this.view.rotation.y) * this.time.delta * 2
        this.view.camera.rotation.copy(this.view.rotation)
        this.view.camera.position.set(0, 0, 2)
        
        // Spaceship animation
        this.group.position.z = Math.sin(this.time.elapsed * 0.5) * 6
        this.group.rotation.y = 0.5
        
        // Light follow
        const targetPos = this.group.position.clone()
        this.light.position.copy(targetPos).setLength(targetPos.length() - 0.5)
        this.light.target.position.copy(targetPos)
    }
}