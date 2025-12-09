import EventEmitter from './EventEmitter.js'

export default class Time extends EventEmitter {
    constructor() {
        super()
        
        this.start = Date.now() / 1000
        this.current = this.start
        this.elapsed = 0
        this.delta = 16
        this.playing = true
        
        this.tick = this.tick.bind(this)
        this.tick()
    }
    
    play() {
        this.playing = true
    }
    
    pause() {
        this.playing = false
    }
    
    tick() {
        this.ticker = requestAnimationFrame(this.tick)
        
        const current = Date.now() / 1000
        this.delta = Math.min(current - this.current, 60)
        this.elapsed += this.playing ? this.delta : 0
        this.current = current
        
        if (this.playing) {
            this.trigger('tick')
        }
    }
    
    stop() {
        cancelAnimationFrame(this.ticker)
    }
}