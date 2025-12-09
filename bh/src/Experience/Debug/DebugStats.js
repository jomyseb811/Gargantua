import StatsJs from 'stats.js'

export default class DebugStats {
    constructor() {
        this.instance = new StatsJs()
        this.instance.showPanel(3)
        this.active = false
        this.max = 120
        this.ignoreMaxed = true
        this.activate()
    }
    
    activate() {
        this.active = true
        document.body.appendChild(this.instance.dom)
    }
    
    deactivate() {
        this.active = false
        document.body.removeChild(this.instance.dom)
    }
    
    setRenderPanel(context) {
        this.render = {
            context,
            extension: context.getExtension('EXT_disjoint_timer_query_webgl2')
        }
        
        this.render.panel = this.instance.addPanel(new StatsJs.Panel('Render (ms)', '#f8f', '#212'))
        
        const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && context instanceof WebGL2RenderingContext
        if (!isWebGL2 || !this.render.extension) this.deactivate()
    }
    
    beforeRender() {
        if (!this.active) return
        
        this.queryCreated = false
        let queryAvailable = false
        
        if (this.render.query) {
            queryAvailable = this.render.context.getQueryParameter(this.render.query, this.render.context.QUERY_RESULT_AVAILABLE)
            const disjoint = this.render.context.getParameter(this.render.extension.GPU_DISJOINT_EXT)
            
            if (queryAvailable && !disjoint) {
                const time = this.render.context.getQueryParameter(this.render.query, this.render.context.QUERY_RESULT)
                const ms = Math.min(time / 1000000, this.max)
                if (!(ms === this.max && this.ignoreMaxed)) {
                    this.render.panel.update(ms, this.max)
                }
            }
        }
        
        if (queryAvailable || !this.render.query) {
            this.queryCreated = true
            this.render.query = this.render.context.createQuery()
            this.render.context.beginQuery(this.render.extension.TIME_ELAPSED_EXT, this.render.query)
        }
    }
    
    afterRender() {
        if (!this.active) return
        if (this.queryCreated) {
            this.render.context.endQuery(this.render.extension.TIME_ELAPSED_EXT)
        }
    }
    
    update() {
        if (!this.active) return
        this.instance.update()
    }
    
    destroy() {
        this.deactivate()
    }
}