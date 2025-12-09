import * as THREE from 'three'
import vertexShader from '../shaders/blackHoleDistortionActive/vertex.glsl'
import fragmentShader from '../shaders/blackHoleDistortionActive/fragment.glsl'

export default new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {},
    vertexShader,
    fragmentShader
})