import * as THREE from 'three'
import vertexShader from '../shaders/starParticles/vertex.glsl'
import fragmentShader from '../shaders/starParticles/fragment.glsl'

export default new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthWrite: false,
    depthTest: false,
    uniforms: {
        uViewHeight: { value: 1024 },
        uSize: { value: 0.001 }
    },
    vertexShader,
    fragmentShader
})