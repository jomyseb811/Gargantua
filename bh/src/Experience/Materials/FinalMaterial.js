import * as THREE from 'three'
import vertexShader from '../shaders/final/vertex.glsl'
import fragmentShader from '../shaders/final/fragment.glsl'

export default new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthWrite: false,
    depthTest: false,
    uniforms: {
        uSpaceTexture: { value: null },
        uDistortionTexture: { value: null },
        uBlackHolePosition: { value: new THREE.Vector2() },
        uRGBShiftRadius: { value: 0.00001 }
    },
    vertexShader,
    fragmentShader
})