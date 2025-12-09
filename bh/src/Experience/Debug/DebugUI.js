import * as dat from 'lil-gui'

export default class DebugUI {
    constructor() {
        this.instance = new dat.GUI({ width: 320, title: 'debug' })
        
        // Custom styles
        const style = document.createElement('style')
        style.textContent = `
            .lil-gui .lil-gui > .children {
                border: none;
                margin-left: var(--folder-indent);
                border-left: 2px solid var(--widget-color);
            }
            .lil-gui.root > .children > .lil-gui > .title {
                border-width: 1px 0 0 0;
            }
        `
        document.head.appendChild(style)
        
        this.tree = { folder: this.instance, children: {} }
    }
    
    getFolder(path) {
        const parts = path.split('/')
        let branch = this.tree
        
        for (const part of parts) {
            if (!branch.children[part]) {
                branch.children[part] = {
                    folder: branch.folder.addFolder(part),
                    children: {}
                }
                branch.children[part].folder.close()
            }
            branch = branch.children[part]
        }
        
        return branch.folder
    }
}