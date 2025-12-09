import EventEmitter from './EventEmitter.js'
import Experience from '../Experience.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'

export default class Resources extends EventEmitter {
    constructor() {
        super()
        this.experience = new Experience()
        this.renderer = this.experience.renderer.instance
        this.setLoaders()
        this.toLoad = 0
        this.loaded = 0
        this.items = {}
    }
    
    setLoaders() {
        this.loaders = []
        
        // Images
        this.loaders.push({
            extensions: ['jpg', 'png'],
            action: (resource) => {
                const img = new Image()
                img.onload = () => this.fileLoadEnd(resource, img)
                img.onerror = () => this.fileLoadEnd(resource, img)
                img.src = resource.source
            }
        })
        
        // Draco
        const dracoLoader = new DRACOLoader()
        dracoLoader.setDecoderPath('draco/')
        
        this.loaders.push({
            extensions: ['drc'],
            action: (resource) => {
                dracoLoader.load(resource.source, (data) => {
                    this.fileLoadEnd(resource, data)
                    DRACOLoader.releaseDecoderModule()
                })
            }
        })
        
        // GLTF
        const gltfLoader = new GLTFLoader()
        gltfLoader.setDRACOLoader(dracoLoader)
        
        this.loaders.push({
            extensions: ['glb', 'gltf'],
            action: (resource) => {
                gltfLoader.load(resource.source, (data) => this.fileLoadEnd(resource, data))
            }
        })
        
        // FBX
        const fbxLoader = new FBXLoader()
        this.loaders.push({
            extensions: ['fbx'],
            action: (resource) => {
                fbxLoader.load(resource.source, (data) => this.fileLoadEnd(resource, data))
            }
        })
        
        // HDR
        const rgbeLoader = new RGBELoader()
        this.loaders.push({
            extensions: ['hdr'],
            action: (resource) => {
                rgbeLoader.load(resource.source, (data) => this.fileLoadEnd(resource, data))
            }
        })
    }
    
    load(resources = []) {
        resources.forEach(resource => {
            this.toLoad++
            const match = resource.source.match(/\.([a-z]+)$/)
            if (match) {
                const ext = match[1]
                const loader = this.loaders.find(l => l.extensions.includes(ext))
                loader ? loader.action(resource) : console.warn(`No loader for ${resource.source}`)
            } else {
                console.warn(`No extension for ${resource.source}`)
            }
        })
    }
    
    fileLoadEnd(resource, data) {
        this.loaded++
        this.items[resource.name] = data
        this.trigger('fileEnd', [resource, data])
        if (this.loaded === this.toLoad) this.trigger('end')
    }
}