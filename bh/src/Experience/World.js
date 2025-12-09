import BlackHole from './BlackHole.js'
import Experience from './Experience.js'
import Stars from './Star.js'

export default class World {
    constructor() {
        this.experience = new Experience()
        this.scenes = this.experience.scenes
        
        this.blackHole = new BlackHole()
        this.stars = new Stars()
        
        // Optional spaceship when resources load
        // this.experience.resources.on('groupEnd', (group) => {
        //     if(group.name === 'base') this.spaceship = new Spaceship()
        // })
    }
    
    resize() {
        this.blackHole?.resize()
    }
    
    update() {
        this.blackHole?.update()
        // this.spaceship?.update()
    }
}