import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Configuration ---
const CONFIG = {
    flowerType: 'lotus', 
    maxPetalCount: 24, 
    growthDuration: 3, 
    petalWidth: 1.2, 
    petalHeight: 3.5, 
    isPlaying: true,
    progress: 0.5, 
    sphereRadius: 1.8,
    baseTiltAngle: -1.659, 
    hueOffset: 0,
};

const FLOWER_SETTINGS = {
    lotus: {
        typeId: 0,
        maxPetalsPerLayer: 6,
        colors: [
            { h: 0.92, s: 0.6, l: 0.75 },
            { h: 0.94, s: 0.7, l: 0.70 },
            { h: 0.96, s: 0.65, l: 0.68 }
        ]
    },
    chrysanthemum: {
        typeId: 2,
        maxPetalsPerLayer: 12,
        colors: [
            { h: 0.9, s: 0.7, l: 0.7 },
            { h: 0.92, s: 0.8, l: 0.65 },
            { h: 0.88, s: 0.65, l: 0.75 }
        ]
    },
    cherry: {
        typeId: 3,
        maxPetalsPerLayer: 5,
        colors: [
            { h: 0.95, s: 0.65, l: 0.72 },
            { h: 0.96, s: 0.7, l: 0.68 },
            { h: 0.94, s: 0.6, l: 0.75 }
        ]
    }
};

// --- Scene Setup ---
const container = document.getElementById('container');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = false; 
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
camera.position.set(8, 8, 8);
controls.enableDamping = true;

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const spotLight = new THREE.SpotLight(0xffffff, 80);
spotLight.position.set(5, 10, 5);
spotLight.castShadow = false;
scene.add(spotLight);

const lightPositions = [
    [8, 5, 8], [-8, 5, -8], [8, -2, -8], [-8, -2, 8], [0, 8, 0], [0, -3, 0]
];
lightPositions.forEach(pos => {
    const pointLight = new THREE.PointLight(0xffffff, 25);
    pointLight.position.set(pos[0], pos[1], pos[2]);
    scene.add(pointLight);
});

const directionalLights = [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1]];
directionalLights.forEach(dir => {
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.4);
    dirLight.position.set(dir[0] * 10, dir[1] * 10, dir[2] * 10);
    scene.add(dirLight);
});

// --- Shader Material for Petals ---
    const petalVertexShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vColor;
    attribute vec3 aColor;
    uniform float uProgress;
    uniform float uBend;
    uniform float uTilt;
    uniform int uType;

    void main() {
        vUv = uv;
        vColor = aColor;
        vec3 pos = position;
        float h = (uType == 2) ? 4.2 : 3.5;
        float normalizedY = pos.y / h;
        float taper = 1.0, bowlEffect = 0.0;

        if (uType == 0) {
            float baseTaper = sin(normalizedY * 3.14159265);
            float heartNarrowing = 1.0 - exp(-normalizedY * 4.0) * 0.6;
            float outerFullness = 1.0 + sin(normalizedY * 1.57) * 0.3;
            taper = pow(baseTaper, 0.75) * heartNarrowing * outerFullness;
            bowlEffect = (pos.x/1.2)*(pos.x/1.2) * 1.8 * sin(normalizedY * 3.14159265);
        } else if (uType == 2) {
            taper = pow(sin(normalizedY * 3.14159265), 0.25) * 0.35;
            bowlEffect = (pos.x/0.45)*(pos.x/0.45) * 0.15 * sin(normalizedY * 3.14159265);
            if (normalizedY > 0.85) {
                float tipFactor = (normalizedY - 0.85) / 0.15;
                pos.z += tipFactor * tipFactor * 0.3;
                pos.x *= (1.0 - tipFactor * 0.2);
            }
        } else if (uType == 3) {
            // Cherry Blossom Shape: Classic single heart-like notch at the top
            float baseShape = sin(normalizedY * 3.14159265 * 0.8 + 0.2);
            float widthFactor = 1.0 + normalizedY * 0.6;
            taper = baseShape * widthFactor;
            
            // Clean, deep V-notch at the top
            if (normalizedY > 0.8) {
                float tipDist = (normalizedY - 0.8) / 0.2;
                float xNorm = abs(pos.x / (1.2 * 0.5 * taper));
                // V-shape notch: deeper in the center
                float notchEffect = max(0.0, 1.0 - xNorm * 2.0) * 0.25 * tipDist;
                pos.y -= notchEffect;
            }
            bowlEffect = (pos.x/1.2)*(pos.x/1.2) * 0.5;
        }
        
        pos.x *= taper;
        pos.z += bowlEffect + sin(normalizedY * 3.14159265) * 0.35 + sin(pos.x * 15.0) * 0.02 * normalizedY;
        float angle = normalizedY * uBend;
        float newZ, newY;
        if (abs(uBend) < 0.001) { newZ = 0.0; newY = pos.y; }
        else {
            float absB = abs(uBend), absA = abs(angle);
            newZ = (uBend > 0.0 ? 1.0 : -1.0) * (1.0 - cos(absA)) * (h / absB);
            newY = sin(absA) * (h / absB);
        }
        pos.y = newY - pos.z * sin(angle);
        pos.z = newZ + pos.z * cos(angle);
        float cosT = cos(uTilt), sinT = sin(uTilt);
        float ty = pos.y * cosT - pos.z * sinT, tz = pos.y * sinT + pos.z * cosT;
        pos.y = ty; pos.z = tz;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vNormal = normalMatrix * normal;
    }
`;

const petalFragmentShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vColor;
    uniform float uOpacity;
    uniform int uType;
    uniform float uHueOffset;

    vec3 hueShift(vec3 color, float shift) {
        vec3 k = vec3(0.57735, 0.57735, 0.57735);
        float cosAngle = cos(shift * 6.2831853);
        return color * cosAngle + cross(k, color) * sin(shift * 6.2831853) + k * dot(k, color) * (1.0 - cosAngle);
    }

    void main() {
        vec3 normal = normalize(vNormal);
        vec3 l1=normalize(vec3(1,1,1)), l2=normalize(vec3(-1,1,-1)), l3=normalize(vec3(0,-1,0)), l4=normalize(vec3(0,1,0));
        float lighting = clamp(0.7 + (dot(normal,l1)*0.5+0.5 + dot(normal,l2)*0.5+0.5 + dot(normal,l3)*0.5+0.5 + dot(normal,l4)*0.5+0.5)*0.1 + (max(dot(-normal,l1),0.0)+max(dot(-normal,l2),0.0))*0.3 + pow(1.0-abs(dot(normal,vec3(0,0,1))),1.0)*0.2, 0.8, 1.3);
        
        vec3 baseColor = hueShift(vColor, uHueOffset);
        vec3 tipColor = mix(baseColor, vec3(0.95, 0.88, 0.92), 0.8);
        vec3 gradColor = mix(baseColor, tipColor, pow(vUv.y, 0.7));
        float edgeEffect = smoothstep(0.0, 0.2, min(vUv.x, 1.0 - vUv.x));
        gradColor = mix(gradColor * 1.1, gradColor, edgeEffect);
        if (uType == 2) gradColor += (sin(vUv.x * 18.0 + vUv.y * 8.0) * 0.025 + sin(vUv.x * 30.0) * sin(vUv.y * 20.0) * 0.015) * (1.0 - pow(vUv.y, 0.7) * 0.5);
        else gradColor += (pow(1.0 - abs(sin(vUv.x * 120.0 + vUv.y * 10.0)), 3.0) * 0.06 + sin(vUv.x * 250.0) * 0.015) * smoothstep(0.0, 0.2, vUv.y) * (1.0 - vUv.y * 0.3) * lighting * 0.6 + sin(vUv.x * 40.0) * 0.02 * (1.0 - vUv.y);
        gl_FragColor = vec4(gradColor * lighting, uOpacity);
    }
`;

class Flower {
    constructor() {
        this.group = new THREE.Group();
        this.petals = [];
        this.fallingGroups = [];
        this.layerStates = [];
        this.visualLayerMap = [];
        this.layerMaterials = new Map();
        this.materialPool = []; // 材质池，用于掉落的花瓣
        this.updateGeometry();
        scene.add(this.group);
    }

    getFallingMaterial(sourceMaterial) {
        let m = this.materialPool.pop();
        if (!m) {
            m = sourceMaterial.clone();
        } else {
            // 同步最新的 uniform 值
            for (let key in sourceMaterial.uniforms) {
                if (m.uniforms[key]) m.uniforms[key].value = sourceMaterial.uniforms[key].value;
            }
        }
        return m;
    }

    updateGeometry() {
        if (this.geometry) this.geometry.dispose();
        const h = (CONFIG.flowerType === 'chrysanthemum') ? 4.2 : 3.5;
        this.geometry = new THREE.PlaneGeometry(CONFIG.petalWidth, h, 32, 60);
        this.geometry.translate(0, h / 2, 0);
    }

    triggerLayerFall(layerIndex) {
        const petalsToFall = this.petals.filter(p => p.layer === layerIndex && !p.isFallen);
        if (petalsToFall.length === 0) return;
        
        const fallGroup = new THREE.Group();
        scene.add(fallGroup);
        
        // 使用材质池获取材质，避免重复 clone
        const sharedMaterial = this.getFallingMaterial(petalsToFall[0].mesh.material);
        
        const petalsData = petalsToFall.map(p => {
            p.isFallen = true;
            const clone = new THREE.Mesh(p.mesh.geometry, sharedMaterial);
            // 确保位置和旋转完全同步
            p.mesh.updateMatrixWorld();
            clone.position.copy(p.mesh.position);
            clone.quaternion.copy(p.mesh.quaternion);
            clone.scale.copy(p.mesh.scale);
            fallGroup.add(clone);
            return {
                mesh: clone,
                velocity: new THREE.Vector3((Math.random()-0.5)*0.05, -0.02-Math.random()*0.03, (Math.random()-0.5)*0.05),
                rotVelocity: new THREE.Vector3((Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02),
                flutterOffset: Math.random()*Math.PI*2, 
                flutterSpeed: 2+Math.random()*2, 
                flutterAmp: 0.02+Math.random()*0.03, 
                windEffect: 0.05+Math.random()*0.1, 
                life: 1.0
            };
        });
        this.fallingGroups.push({ group: fallGroup, petals: petalsData, material: sharedMaterial });
    }

    resetFallFlags() {
        this.petals.forEach(p => p.isFallen = false);
        this.layerStates.forEach((s, i) => {
            s.progress = 1.0 - i * (1.0 / this.layerStates.length);
            s.isFallenTriggered = false;
        });
    }

    updateFalling(deltaTime) {
        const time = performance.now() * 0.001;
        for (let i = this.fallingGroups.length - 1; i >= 0; i--) {
            const fg = this.fallingGroups[i];
            let allDead = true;
            fg.petals.forEach(p => {
                if (p.life > 0) {
                    p.velocity.y -= 0.002 * deltaTime * 60; 
                    p.velocity.multiplyScalar(0.98);
                    const windX = Math.sin(time*0.5+p.flutterOffset)*0.01+p.windEffect, 
                          windZ = Math.cos(time*0.3)*0.005, 
                          flutter = Math.sin(time*p.flutterSpeed+p.flutterOffset)*p.flutterAmp;
                    p.mesh.position.x += (p.velocity.x+windX+flutter)*deltaTime*60; 
                    p.mesh.position.y += p.velocity.y*deltaTime*60; 
                    p.mesh.position.z += (p.velocity.z+windZ)*deltaTime*60;
                    p.mesh.rotation.x += (p.rotVelocity.x+Math.sin(time+p.flutterOffset)*0.02)*deltaTime*60; 
                    p.mesh.rotation.y += (p.rotVelocity.y+0.01)*deltaTime*60; 
                    p.mesh.rotation.z += (p.rotVelocity.z+flutter*2)*deltaTime*60;
                    p.life -= deltaTime * 0.35; 
                    fg.material.uniforms.uOpacity.value = Math.max(0, p.life * 1.5);
                    if (p.life > 0) allDead = false;
                }
            });
            if (allDead) {
                scene.remove(fg.group);
                // 回收到材质池而不是 dispose
                if (fg.material) this.materialPool.push(fg.material);
                this.fallingGroups.splice(i, 1);
            }
        }
    }

    update(deltaTime, manualProgress = null) {
        const settings = FLOWER_SETTINGS[CONFIG.flowerType], maxP = settings.maxPetalsPerLayer, total = CONFIG.maxPetalCount, layerCount = Math.ceil(total / maxP), period = 1.0 / layerCount;
        if (this.layerStates.length !== layerCount) {
            this.layerStates = Array.from({length: layerCount}, (_, l) => ({ progress: 1.0 - l * period, isFallenTriggered: false }));
            this.globalTime = 0;
        }
        if (this.petals.length !== total) { if (this.petals.length > total) this.reset(); while (this.petals.length < total) this.addPetal(this.petals.length); }
        if (this.petals.length > 0 && this.petals[0].mesh.material.uniforms.uType.value !== settings.typeId) { this.reset(); return; }

        if (CONFIG.isPlaying && manualProgress === null) {
            this.globalTime = (this.globalTime || 0) + (deltaTime / CONFIG.growthDuration) * period;
            for (let l = 0; l < layerCount; l++) {
                const oldP = this.layerStates[l].progress;
                // 使用更平稳的进度计算，避免 globalTime 累加误差
                let newP = 1.0 - ((this.globalTime + l * period) % 1.0);
                
                // 严格的脱落触发逻辑：只有在跨越 0.9->1.0 (即重置点) 的那一帧触发
                if (oldP < 0.2 && newP > 0.8 && !this.layerStates[l].isFallenTriggered) {
                    this.layerStates[l].isFallenTriggered = true; 
                    this.triggerLayerFall(l);
                    // 核心修复：脱落触发后，立即将该层标记为未脱落状态，以便新的花蕾显示
                    this.petals.forEach(p => { if (p.layer === l) p.isFallen = false; });
                }
                if (newP < 0.8) this.layerStates[l].isFallenTriggered = false;
                this.layerStates[l].progress = newP;
            }
        }

        // 核心优化：固定渲染排序。不再根据 progress 动态排序，而是根据固定的 layer 索引
        // 这样可以彻底消除由于排序切换导致的 z-buffer 闪烁（抖动感）
        if (this.visualLayerMap.length !== layerCount) {
            this.visualLayerMap = new Array(layerCount);
            for(let i=0; i<layerCount; i++) this.visualLayerMap[i] = i; 
        }

        this.petals.forEach((p, i) => {
            const lP = (manualProgress !== null) ? (1.0 - (((1.0 - manualProgress) * period + p.layer * period) % 1.0)) : this.layerStates[p.layer].progress;
            
            // 核心修复：计算逻辑浮点层级。
            // 1.0 是新芽，0.0 是盛开。逻辑层级随绽放从 0 平滑增加到 layerCount-1
            const logicalLayer = (1.0 - lP) * (layerCount - 1);
            const vL = logicalLayer; 

            if (manualProgress !== null) p.isFallen = lP < 0.02;
            
            const dP = Math.max(0.4, Math.min(1.0, 0.5 + lP * 0.25));
            const maturity = THREE.MathUtils.clamp((0.75 - dP) / 0.25, 0, 1);
            
            let bend = (dP <= 0.5) ? THREE.MathUtils.lerp(-Math.PI*3.5, 0, dP/0.5) : THREE.MathUtils.lerp(0, Math.PI*2.8, (dP-0.5)/0.5);
            const baseT = (0.6 + CONFIG.baseTiltAngle) * Math.PI;
            
            // 使用浮点层级计算倾角和半径，确保过渡绝对平滑
            const startT = 0.05 * Math.PI + vL * (settings.typeId === 2 ? 0.06 : 0.18);
            const layerT = vL * (settings.typeId === 2 ? 0.1 : 0.22);
            
            let tilt = THREE.MathUtils.lerp(startT, baseT - layerT, dP);
            if (dP < 0.65) tilt -= vL * (settings.typeId === 2 ? 0.08 : 0.15) * ((0.65 - dP) / 0.15);
            
            p.mesh.material.uniforms.uBend.value = bend; 
            p.mesh.material.uniforms.uTilt.value = tilt; 
            p.mesh.material.uniforms.uProgress.value = dP;
            p.mesh.material.uniforms.uOpacity.value = p.isFallen ? 0 : 1; 
            p.mesh.material.uniforms.uHueOffset.value = CONFIG.hueOffset; // 实时同步色调
            p.mesh.scale.setScalar(THREE.MathUtils.lerp(0.65, 1, maturity));
            
            const layerOffset = (settings.typeId === 2) ? (p.layer * Math.PI / 12) : (p.layer * Math.PI / 6); 
            const angle = (i % maxP / maxP) * 2 * Math.PI + layerOffset; // p.layer * Math.PI / 6 即 30度
            // 半径现在跟随逻辑层级平滑扩张
            const radius = THREE.MathUtils.lerp(0.002, vL * 0.15 + 0.08, maturity);
            const y = -vL * 0.06 + THREE.MathUtils.lerp(0.15, 0, maturity);
            
            p.mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius); 
            p.mesh.rotation.y = Math.PI/2 - angle;
            
            // 渲染排序也使用逻辑层级的整数部分，保证遮挡关系正确
            p.mesh.renderOrder = layerCount - Math.floor(vL);
        });
    }

    addPetal(index) {
        const settings = FLOWER_SETTINGS[CONFIG.flowerType], maxP = settings.maxPetalsPerLayer, layer = Math.floor(index / maxP);
        const geometry = this.geometry.clone(), baseHSL = settings.colors[index % settings.colors.length], rand = (Math.sin(index * 12.34) * 0.5 + 0.5) * 0.1;
        const color = new THREE.Color().setHSL((baseHSL.h + rand * 0.05) % 1.0, Math.max(0.4, Math.min(0.8, baseHSL.s + rand*0.2-0.1)), Math.max(0.4, Math.min(0.85, baseHSL.l + rand*0.15-0.075)));
        const colors = new Float32Array(geometry.attributes.position.count * 3);
        for(let i=0; i<colors.length; i+=3) { colors[i]=color.r; colors[i+1]=color.g; colors[i+2]=color.b; }
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        if (!this.layerMaterials.has(layer)) {
            this.layerMaterials.set(layer, new THREE.ShaderMaterial({
                vertexShader: petalVertexShader, fragmentShader: petalFragmentShader, transparent: true, side: THREE.DoubleSide, depthWrite: true, depthTest: true, alphaTest: 0.05,
                uniforms: { uProgress:{value:0}, uBend:{value:0}, uTilt:{value:0}, uType:{value:settings.typeId}, uOpacity:{value:1}, uHueOffset:{value:CONFIG.hueOffset} }
            }));
        }
        const mesh = new THREE.Mesh(geometry, this.layerMaterials.get(layer));
        this.petals.push({ mesh, layer, index, isFallen: false });
        this.group.add(mesh);
    }

    reset() {
        this.petals.forEach(p => { this.group.remove(p.mesh); p.mesh.geometry.dispose(); });
        this.layerMaterials.forEach(m => m.dispose());
        this.petals = []; this.layerMaterials.clear(); this.updateGeometry();
    }
}

const flower = new Flower();
let lastTime = performance.now();

function animate(time) {
    requestAnimationFrame(animate);
    const dT = (time - lastTime) / 1000; lastTime = time;
    if (CONFIG.isPlaying) {
        flower.update(dT);
        if (flower.layerStates.length > 0) CONFIG.progress = 1.0 - ((flower.globalTime % (1.0/flower.layerStates.length)) / (1.0/flower.layerStates.length));
    } else flower.update(dT, CONFIG.progress);
    flower.updateFalling(dT); controls.update(); renderer.render(scene, camera);
}

document.querySelectorAll('.style-item').forEach(item => {
    item.addEventListener('click', () => {
        const type = item.getAttribute('data-type'); if (type === CONFIG.flowerType) return;
        document.querySelectorAll('.style-item').forEach(i => i.classList.remove('active')); item.classList.add('active');
        CONFIG.flowerType = type; CONFIG.maxPetalCount = (type === 'lotus' ? 24 : (type === 'cherry' ? 25 : 72)); CONFIG.growthDuration = 3; 
    });
});
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

const hueSlider = document.getElementById('hueSlider');
if (hueSlider) {
    hueSlider.addEventListener('input', (e) => {
        CONFIG.hueOffset = parseFloat(e.target.value);
    });
}

animate(performance.now());