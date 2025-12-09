import EventEmitter from './EventEmitter.js'

export default class Sizes extends EventEmitter {
    constructor() {
        super()
        
        this.viewport = {}
        this.$sizeViewport = document.createElement('div')
        Object.assign(this.$sizeViewport.style, {
            width: '100vw',
            height: '100vh',
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none'
        })
        
        this.resize = this.resize.bind(this)
        window.addEventListener('resize', this.resize)
        this.resize()
    }
    
    resize() {
        document.body.appendChild(this.$sizeViewport)
        this.viewport.width = this.$sizeViewport.offsetWidth
        this.viewport.height = this.$sizeViewport.offsetHeight
        document.body.removeChild(this.$sizeViewport)
        
        this.width = window.innerWidth
        this.height = window.innerHeight
        
        this.trigger('resize')
    }
}