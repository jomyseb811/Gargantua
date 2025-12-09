import * as THREE from 'three'
import EventEmitter from './Utils/EventEmitter.js'
import Loader from './Utils/Loader.js'

export default class Resources extends EventEmitter {
    constructor(assets) {
        super()
        
        this.items = {}
        this.loader = new Loader()
        this.groups = { assets: [...assets], loaded: [], current: null }
        
        this.loader.on('fileEnd', (resource, data) => {
            let item = data
            if (resource.type === 'texture') {
                if (!(data instanceof THREE.Texture)) {
                    item = new THREE.Texture(data)
                }
                item.needsUpdate = true
            }
            
            this.items[resource.name] = item
            this.groups.current.loaded++
            this.trigger('progress', [this.groups.current, resource, item])
        })
        
        this.loader.on('end', () => {
            this.groups.loaded.push(this.groups.current)
            this.trigger('groupEnd', [this.groups.current])
            
            this.groups.assets.length > 0 ? this.loadNextGroup() : this.trigger('end')
        })
        
        this.loadNextGroup()
    }
    
    loadNextGroup() {
        this.groups.current = this.groups.assets.shift()
        this.groups.current.toLoad = this.groups.current.items.length
        this.groups.current.loaded = 0
        this.loader.load(this.groups.current.items)
    }
    
    destroy() {
        Object.values(this.items).forEach(item => {
            if (item instanceof THREE.Texture) item.dispose()
        })
    }
}