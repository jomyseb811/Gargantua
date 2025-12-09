import './style.css'
import Experience from './Experience/Experience.js'

// Create experience
let experienceInstance = null;

const initExperience = () => {
    const targetElement = document.querySelector('.experience')
    if (!targetElement) {
        console.error('Could not find element with class "experience"')
        return
    }
    experienceInstance = new Experience({ targetElement })
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExperience)
} else {
    initExperience()
}

// Handle resize
window.addEventListener('resize', () => {
    experienceInstance?.resize()
})

// Start animation loop
const animate = () => {
    experienceInstance?.update()
    requestAnimationFrame(animate)
}
animate()