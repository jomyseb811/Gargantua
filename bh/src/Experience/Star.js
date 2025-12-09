import * as THREE from 'three'
import Experience from './Experience.js'
import StarsParticlesMaterial from './Materials/StarParticleMaterial.js'

export default class Stars {
    constructor() {
        const exp = new Experience()
        this.scenes = exp.scenes
        this.renderer = exp.renderer
        this.sizes = exp.sizes
        
        this.setParticles()
    }
    
    setParticles() {
        const count = 10000
        const positions = new Float32Array(count * 3)
        const sizes = new Float32Array(count)
        const colors = new Float32Array(count * 3)
        
        for(let i = 0; i < count; i++) {
            const i3 = i * 3
            
            // Spherical distribution
            const theta = Math.random() * Math.PI * 2
            const phi = Math.acos(Math.random() * 2 - 1)
            const radius = 400
            
            positions[i3] = Math.sin(phi) * Math.cos(theta) * radius
            positions[i3 + 1] = Math.sin(phi) * Math.sin(theta) * radius
            positions[i3 + 2] = Math.cos(phi) * radius
            
            sizes[i] = Math.random()
            
            const color = new THREE.Color().setHSL(Math.random(), 1, 0.8)
            colors[i3] = color.r
            colors[i3 + 1] = color.g
            colors[i3 + 2] = color.b
        }
        
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
        
        const material = StarsParticlesMaterial
        material.uniforms.uViewHeight.value = this.sizes.height
        
        this.points = new THREE.Points(geometry, material)
        this.points.frustumCulled = false
        this.scenes.space.add(this.points)
    }
    
    resize() {
        this.points.material.uniforms.uViewHeight.value = this.sizes.height
    }
    
    update() {}
}