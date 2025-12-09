export default class {
    constructor() {
        this.callbacks = { base: {} }
    }
    
    on(names, callback) {
        if (!names || !callback) {
            console.warn('Invalid names or callback')
            return false
        }
        
        this.resolveNames(names).forEach(nameStr => {
            const name = this.resolveName(nameStr)
            if (!this.callbacks[name.namespace]) {
                this.callbacks[name.namespace] = {}
            }
            if (!Array.isArray(this.callbacks[name.namespace][name.value])) {
                this.callbacks[name.namespace][name.value] = []
            }
            this.callbacks[name.namespace][name.value].push(callback)
        })
        
        return this
    }
    
    off(names) {
        if (!names) {
            console.warn('Invalid names')
            return false
        }
        
        this.resolveNames(names).forEach(nameStr => {
            const name = this.resolveName(nameStr)
            
            if (name.namespace !== 'base' && name.value === '') {
                delete this.callbacks[name.namespace]
            } else {
                if (name.namespace === 'base') {
                    for (const ns in this.callbacks) {
                        if (Array.isArray(this.callbacks[ns]?.[name.value])) {
                            delete this.callbacks[ns][name.value]
                            if (Object.keys(this.callbacks[ns]).length === 0) {
                                delete this.callbacks[ns]
                            }
                        }
                    }
                } else if (Array.isArray(this.callbacks[name.namespace]?.[name.value])) {
                    delete this.callbacks[name.namespace][name.value]
                    if (Object.keys(this.callbacks[name.namespace]).length === 0) {
                        delete this.callbacks[name.namespace]
                    }
                }
            }
        })
        
        return this
    }
    
    trigger(name, args = []) {
        if (!name) {
            console.warn('Invalid name')
            return false
        }
        
        const names = this.resolveNames(name)
        if (names.length === 0) return null
        
        const resolvedName = this.resolveName(names[0])
        let finalResult = null
        
        if (resolvedName.namespace === 'base') {
            for (const ns in this.callbacks) {
                const callbacks = this.callbacks[ns]?.[resolvedName.value]
                if (Array.isArray(callbacks)) {
                    callbacks.forEach(callback => {
                        const result = callback.apply(this, args)
                        if (finalResult === null) finalResult = result
                    })
                }
            }
        } else {
            const callbacks = this.callbacks[resolvedName.namespace]?.[resolvedName.value]
            if (Array.isArray(callbacks)) {
                callbacks.forEach(callback => {
                    const result = callback.apply(this, args)
                    if (finalResult === null) finalResult = result
                })
            }
        }
        
        return finalResult
    }
    
    resolveNames(names) {
        return names
            .replace(/[^a-zA-Z0-9 ,/.]/g, '')
            .replace(/[,/]+/g, ' ')
            .split(' ')
            .filter(Boolean)
    }
    
    resolveName(name) {
        const parts = name.split('.')
        return {
            original: name,
            value: parts[0],
            namespace: parts.length > 1 && parts[1] !== '' ? parts[1] : 'base'
        }
    }
}