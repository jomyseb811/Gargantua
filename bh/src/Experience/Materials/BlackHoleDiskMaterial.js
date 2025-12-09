import * as THREE from 'three'
import vertexShader from '../shaders/blackHoleDisc/vertex.glsl'
import fragmentShader from '../shaders/blackHoleDisc/fragment.glsl'

export default new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    uniforms: {
        uTime: { value: 0 },
        uNoiseTexture: { value: null },
        uInnerColor: { value: new THREE.Color('#ff8080') },
        uOuterColor: { value: new THREE.Color('#3633ff') }
    },
    vertexShader,
    fragmentShader
})