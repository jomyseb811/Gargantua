import * as THREE from 'three'
import vertexShader from '../shaders/noises/vertex.glsl'
import fragmentShader from '../shaders/noises/fragment.glsl'

export default new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: {},
    vertexShader,
    fragmentShader
})