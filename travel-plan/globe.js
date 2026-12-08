import * as THREE from './assets/three.module.js';
import { groups, destinations } from './destinations.js';

const home = [35, 57],
  rad = Math.PI / 180;
function direction([lat, lon]) {
  return new THREE.Vector3(
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.sin(lat * rad),
    -Math.cos(lat * rad) * Math.sin(lon * rad),
  );
}
export function createGlobe(openPlace, onFailure) {
  const host = document.querySelector('#globe'),
    layer = document.querySelector('#pins');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  host.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  const material = new THREE.MeshStandardMaterial({ roughness: 1 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), material);
  scene.add(globe, new THREE.AmbientLight(0xffffff, 1.85));
  const light = new THREE.DirectionalLight(0xfff5db, 2);
  scene.add(light);
  let [lat, lon] = home,
    target = null,
    frame = 0,
    group = null,
    stopped = false;
  const texture = new THREE.TextureLoader().load('./assets/atlas.webp', schedule, undefined, fail);
  texture.colorSpace = THREE.SRGBColorSpace;
  material.map = texture;
  const points = destinations.map((d) => {
    const b = document.createElement('button'),
      label = document.createElement('span');
    b.className = 'pin';
    b.style.setProperty('--color', groups[d.group].color);
    b.setAttribute('aria-label', d.name);
    label.textContent = d.name;
    b.append(label);
    layer.append(b);
    b.onclick = () => openPlace(d);
    return { b, label, d, pos: direction(d.coord) };
  });
  function fail() {
    stopped = true;
    layer.replaceChildren();
    renderer.domElement.remove();
    onFailure();
  }
  renderer.domElement.addEventListener('webglcontextlost', fail, { once: true });
  function schedule() {
    if (!frame && !stopped) frame = requestAnimationFrame(render);
  }
  function render() {
    frame = 0;
    if (stopped) return;
    if (target) {
      const dx = ((((target[1] - lon + 540) % 360) + 360) % 360) - 180,
        dy = target[0] - lat;
      const step = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.16;
      lon += dx * step;
      lat += dy * step;
      if (Math.abs(dx) + Math.abs(dy) < 0.08 || step === 1) target = null;
    }
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const size = new THREE.Vector2();
    renderer.getSize(size);
    if (size.x !== w || size.y !== h) renderer.setSize(w, h);
    const scale = Math.max(1.1, (1.1 * h) / w);
    camera.top = scale;
    camera.bottom = -scale;
    camera.right = (scale * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const front = direction([lat, lon]);
    camera.position.copy(front).multiplyScalar(4);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    light.position.copy(camera.localToWorld(new THREE.Vector3(-3, 4, 1)));
    renderer.render(scene, camera);
    const labels = [],
      dots = [];
    for (const { b, label, d, pos } of points) {
      b.hidden = front.dot(pos) < 0.09 || (group !== null && d.group !== group);
      if (b.hidden) continue;
      const screen = pos.clone().project(camera);
      let x = ((screen.x + 1) * w) / 2,
        y = ((1 - screen.y) * h) / 2;
      // Separate nearby pins at globe scale while keeping their geographic order.
      while (dots.some((p) => Math.hypot(p.x - x, p.y - y) < 16)) y += 12;
      dots.push({ x, y });
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      const width = d.name.length * 11 + 10;
      const left = x + 13 + width > w - 3 ? x - width - 8 : x + 12;
      label.style.left = left - x + 7 + 'px';
      const overlaps = labels.some(
        (p) => left < p.right && left + width > p.left && Math.abs(y - p.y) < 19,
      );
      label.style.display = overlaps ? 'none' : 'block';
      if (!overlaps) labels.push({ left, right: left + width, y });
    }
    if (target) schedule();
  }
  let drag = null;
  host.onpointerdown = (e) => {
    if (drag) return;
    target = null;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lat, lon };
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const speed = 105 / host.clientHeight;
    lon = drag.lon - (e.clientX - drag.x) * speed;
    lat = Math.max(-82, Math.min(82, drag.lat + (e.clientY - drag.y) * speed));
    schedule();
  };
  host.onlostpointercapture = () => {
    drag = null;
  };
  new ResizeObserver(schedule).observe(host);
  schedule();
  return (index) => {
    group = index;
    target = index === null ? home : groups[index].view;
    schedule();
  };
}
