// Phase 1 of the identity story: the Skanderbeg helmet as a live 3D object.
// Scroll drives one continuous shot: a macro close-up pulls back to the full
// helmet under a sweeping light, then a scan line turns metal into wireframe,
// handing over to the 2D line abstraction (phase 2) drawn by CSS.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from './vendor/three/addons/environments/RoomEnvironment.js';
import {MeshoptDecoder} from './vendor/three/addons/libs/meshopt_decoder.module.js';

const story = document.querySelector('.mark-story');
const canvas = story && story.querySelector('.mk-canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fail() {
  story?.classList.remove('has-3d');
  story?.classList.add('no-3d');
}

if (story && canvas && !reduce) {
  try { init(); } catch (err) { console.warn(err); fail(); }
} else fail();

function init() {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  const mobile = matchMedia('(max-width: 800px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 40);

  // Hard, theatrical light: warm key from above, cold rims behind, one moving sweep.
  const key = new THREE.SpotLight(0xffe2b8, 38, 8, 0.42, 0.6, 1.6);
  key.position.set(1.4, 2.4, 1.8);
  scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight(0xcfe0ff, 3.4);
  rimL.position.set(-2.2, 1.2, -2.4);
  const rimR = new THREE.DirectionalLight(0xffffff, 2.6);
  rimR.position.set(2.6, 0.4, -2);
  const sweep = new THREE.PointLight(0xffffff, 7, 3.2, 1.4);
  scene.add(rimL, rimR, sweep);

  const rig = new THREE.Group();      // mouse tilt
  const spin = new THREE.Group();     // scroll rotation
  rig.add(spin);
  scene.add(rig);

  // Scan: solid keeps what is below the line, wireframe keeps what is above.
  const solidPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
  const wirePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -10);
  // Soft beam texture: bright core line, fading vertically and towards both ends.
  const beam = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 64;
    const g = c.getContext('2d');
    const v = g.createLinearGradient(0, 0, 0, 64);
    v.addColorStop(0, 'rgba(255,240,220,0)'); v.addColorStop(.47, 'rgba(255,240,220,.35)');
    v.addColorStop(.5, 'rgba(255,255,255,1)'); v.addColorStop(.53, 'rgba(255,240,220,.35)'); v.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = v; g.fillRect(0, 0, 512, 64);
    g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(0, 0, 512, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.25, 'rgba(0,0,0,1)'); h.addColorStop(.75, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h; g.fillRect(0, 0, 512, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const scanBar = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.06),
    new THREE.MeshBasicMaterial({map: beam, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})
  );
  scene.add(scanBar);

  let size = new THREE.Vector3(1, 1, 1), solidMats = [], wire = null, ready = false;

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(new URL('./models/helmet.glb', import.meta.url).href, gltf => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    size = box.getSize(new THREE.Vector3());
    model.position.sub(box.getCenter(new THREE.Vector3()));
    spin.add(model);
    model.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      m.clippingPlanes = [solidPlane];
      m.transparent = true;
      m.envMapIntensity = 1;
      solidMats.push(m);
    });
    resize();
    ready = true;
    story.classList.add('has-3d');
    requestRender();
    // Build the wireframe after the first frame so the helmet appears without waiting.
    setTimeout(() => {
      const mesh = model.getObjectByProperty('isMesh', true);
      if (!mesh) return;
      const edges = new THREE.EdgesGeometry(mesh.geometry, 24);
      wire = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({color: 0xf3f1eb, transparent: true, opacity: 0, clippingPlanes: [wirePlane], depthWrite: false}));
      mesh.add(wire);
      requestRender();
    }, 60);
  }, undefined, err => { console.warn(err); fail(); });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { resize(); requestRender(); });

  // Pointer tilt, eased.
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
    requestRender();
  }, {passive: true});

  const clamp01 = v => Math.min(1, Math.max(0, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;

  let visible = false, raf = 0, last = -1;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestRender(); }, {rootMargin: '200px'}).observe(story);

  function requestRender() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', requestRender, {passive: true});

  function frame(time) {
    raf = 0;
    if (!ready) return;
    const p = parseFloat(getComputedStyle(story).getPropertyValue('--p')) || 0;

    // Shot A (0 → .24): macro pull-back and turn. Shot B (.2 → .42): scan. Out (.4 → .5).
    const a = ease(clamp01(p / 0.2));
    const scan = clamp01((p - 0.19) / 0.17);
    const out = clamp01((p - 0.36) / 0.08);

    const H = size.y;
    const fit = (H * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 0.8 ? 1.7 : 1.42);
    // Opening frame: head and horns in full, close enough to feel big but far enough
    // that textures and geometry stay crisp (a macro start exposed their resolution).
    const dist = lerp(Math.max(H * 1.15, fit * 0.58), fit, a);
    const lookY = lerp(H * 0.17, H * 0.07, a);
    camera.position.set(lerp(-H * 0.05, 0, a), lookY + lerp(H * 0.02, H * 0.06, a), dist);
    camera.lookAt(0, lookY, 0);

    tx += (mx - tx) * 0.06; ty += (my - ty) * 0.06;
    rig.rotation.y = tx * 0.22;
    rig.rotation.x = ty * 0.08;
    spin.rotation.y = lerp(-0.85, 0.18, a) + scan * 0.55 + Math.sin(time * 0.00035) * 0.03;

    // The sweep light crosses the helmet during the pull-back.
    sweep.position.set(lerp(-1.2, 1.3, a), lerp(0.5, -0.1, a), 0.9);
    sweep.intensity = 7 * (1 - out);
    key.intensity = lerp(14, 38, a) * (1 - out * 0.6);

    // Scan line from top to bottom.
    const y = lerp(H * 0.52, -H * 0.52, scan);
    solidPlane.constant = scan > 0 ? y : 10;
    wirePlane.constant = scan > 0 ? -y : -10;
    const scanOn = scan > 0 && scan < 1 ? 1 : 0;
    scanBar.position.set(0, y, 0); scanBar.scale.set(size.x * 1.9, size.y * 0.9, 1);
    scanBar.quaternion.copy(camera.quaternion);
    scanBar.material.opacity = scanOn * (1 - out);

    for (const m of solidMats) m.opacity = 1 - out;
    if (wire) wire.material.opacity = (scan > 0 ? 0.55 : 0) * (1 - out);
    canvas.style.opacity = String(1 - out);

    renderer.render(scene, camera);

    // Keep animating while visible so the idle drift and eased tilt stay alive.
    const settled = Math.abs(mx - tx) < 0.001 && Math.abs(my - ty) < 0.001 && p === last && out >= 1;
    last = p;
    if (visible && !settled) raf = requestAnimationFrame(frame);
  }
}
