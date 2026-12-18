import * as THREE from '../assets/three.module.js';
import { places, days } from './plan.js';
import { land, lakes, river, honshu, fujiLakes, sumida } from './terrain.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  svg = $('routes'),
  popup = $('popup'),
  topSection = $('route');
const buttons = [...document.querySelectorAll('.days-nav button')];
const coord = (id) => places[id].slice(1),
  name = (id) => places[id][0];
const stops = (day) => [day.legs[0].from, ...day.legs.map((l) => l.to)];
const paint = { air: '#ffc06e', rail: '#83eeff', car: '#d9b2ff', walk: '#ffffff' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = Math.PI / 180;
const unit = ([a, b]) =>
  new THREE.Vector3(
    Math.cos(a * rad) * Math.cos(b * rad),
    Math.sin(a * rad),
    -Math.cos(a * rad) * Math.sin(b * rad),
  );
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 9);
const scene = new THREE.Scene();
const surface = $('land').getContext('2d');
const world = [32, 127, 1.115],
  island = [42.99, 141.32, 0.0072];
let [lat, lon, scale] = world,
  width,
  height,
  radius,
  cy,
  frame,
  renderer,
  texture;
let selected = -1,
  view = 'world',
  part = null,
  shown = -1,
  slide = 0,
  anchor;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toUnits = (r) => r.map(([lon, lat]) => unit([lat, lon]));
const geography = [
  ...honshu.map((r) => [toUnits(r[0]), 'isle']),
  ...fujiLakes.map((r) => [toUnits(r[0]), 'lake']),
  [toUnits(sumida), 'river'],
  ...land.map((r) => [toUnits(r[0]), 'isle']),
  ...lakes.map((r) => [toUnits(r[0]), 'lake']),
  [toUnits(river), 'river'],
];
const vectors = Object.fromEntries(Object.keys(places).map((id) => [id, unit(coord(id))]));

// Every direction of a shared leg uses the same sampled arc.
const paths = new Map();
function sample(leg) {
  const key = [leg.from, leg.to].sort().join('/');
  if (paths.has(key)) return paths.get(key);
  const points = [coord(leg.from), ...leg.via, coord(leg.to)],
    arc = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      steps = leg.mode === 'air' ? 110 : 4;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      // Bend the three flights separately so the outbound and inbound arcs can be followed.
      const bend = leg.mode === 'air' ? Math.sin(Math.PI * t) : 0;
      const north = leg.from === 'hkg' ? 4.7 : leg.to === 'hkg' ? -2.2 : 0;
      const east = leg.from === 'cts' ? 1.4 : 0;
      arc.push(unit([a[0] + (b[0] - a[0]) * t + north * bend, a[1] + (b[1] - a[1]) * t + east * bend]));
    }
  }
  arc.push(unit(points.at(-1)));
  const path = { arc, mode: leg.mode, from: leg.from, to: leg.to };
  paths.set(key, path);
  return path;
}
const routes = days.map((d) => d.legs.map(sample));

// View and overlay share an orthographic camera even at street scale.
const clip = new THREE.Matrix4();
function project(v) {
  const m = clip.elements,
    x = v.x,
    y = v.y,
    z = v.z;
  return [
    ((m[0] * x + m[4] * y + m[8] * z + m[12] + 1) * width) / 2,
    ((1 - m[1] * x - m[5] * y - m[9] * z - m[13]) * height) / 2,
    v.dot(camera.position) > 0,
  ];
}
function init() {
  try {
    const gl = $('earth').getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL unavailable');
    renderer = new THREE.WebGLRenderer({ canvas: $('earth'), context: gl, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const material = new THREE.ShaderMaterial({
      uniforms: { atlas: { value: texture } },
      vertexShader: `varying vec2 tex; varying vec3 n;
    void main(){tex=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D atlas; varying vec2 tex; varying vec3 n;
    void main(){
      vec3 normal=normalize(n);
      vec3 map=texture2D(atlas,tex).rgb;
      float land=smoothstep(-.1,-.008,map.r-map.g);
      vec3 blue=vec3(.07,.235,.382)+vec3(.085,.175,.22)*map.b;
      vec3 ice=mix(vec3(.23,.45,.61),vec3(.86,.936,1.),smoothstep(.61,.92,map.r));
      vec3 col=mix(blue,ice,land);
      vec2 grid=tex*vec2(24.,12.);
      float lines=min(1.,min(abs(fract(grid.x+.5)-.5)/fwidth(grid.x),abs(fract(grid.y+.5)-.5)/fwidth(grid.y)));
      col+=.062*(1.-lines);
      float light=clamp(dot(normal,normalize(vec3(-.52,.63,.61))),0.,1.);
      col*=.48+.60*light;
      float edge=1.-max(0.,normal.z);
      col+=vec3(.18,.42,.62)*pow(edge,3.0)+vec3(.46,.60,.7)*pow(edge,10.0);
      gl_FragColor=vec4(col,1.);
    }`,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), material));
    $('earth').addEventListener('webglcontextlost', () => {
      renderer = null;
      $('earth').hidden = true;
      draw();
    });
  } catch {
    renderer = null;
  }
}

// Orthographic ray/sphere intersection for browsers without GPU acceleration.
let pixels;
function softwareGlobe() {
  if (!texture) return;
  if (!pixels) {
    const src = document.createElement('canvas');
    src.width = texture.image.width;
    src.height = texture.image.height;
    const ctx = src.getContext('2d');
    ctx.drawImage(texture.image, 0, 0);
    pixels = ctx.getImageData(0, 0, src.width, src.height);
  }
  const W = Math.min(840, Math.ceil(width)),
    H = Math.round((W * height) / width);
  const img = surface.createImageData(W, H),
    buf = img.data,
    m = camera.matrixWorld.elements;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = ((i * width) / W - width / 2) / radius,
        y = (cy - (j * height) / H) / radius,
        s = x * x + y * y;
      if (s > 1) continue;
      const z = Math.sqrt(1 - s);
      const a = Math.asin(clamp(m[1] * x + m[5] * y + m[9] * z, -1, 1));
      const b = Math.atan2(-m[2] * x - m[6] * y - m[10] * z, m[0] * x + m[4] * y + m[8] * z);
      const u = Math.floor((0.5 + b / (2 * Math.PI)) * pixels.width) % pixels.width,
        v = clamp(Math.floor((0.5 - a / Math.PI) * pixels.height), 0, pixels.height - 1);
      const p = 4 * (u + v * pixels.width),
        c = pixels.data[p],
        isLand = c - pixels.data[p + 1] > -14;
      const o = 4 * (j * W + i),
        light = 0.48 + 0.56 * Math.max(0, -x * 0.52 + y * 0.63 + z * 0.61),
        edge = (1 - z) ** 3;
      buf[o] = (isLand ? c : 32) * light + edge * 70;
      buf[o + 1] = (isLand ? c + 19 : 92) * light + edge * 140;
      buf[o + 2] = (isLand ? c + 35 : 138) * light + edge * 200;
      buf[o + 3] = 255;
    }
  const frame = document.createElement('canvas');
  frame.width = W;
  frame.height = H;
  frame.getContext('2d').putImageData(img, 0, 0);
  surface.drawImage(frame, 0, 0, width, height);
}
function base() {
  const detail = scale < 0.075 && Math.abs(lat - 39.5) < 6.8 && Math.abs(lon - 140) < 5.8;
  const opacity = detail ? clamp((0.075 - scale) / 0.045, 0, 1) : 0;
  $('earth').style.visibility = opacity === 1 ? 'hidden' : 'visible';
  if (opacity < 1) {
    if (renderer) renderer.render(scene, camera);
    else softwareGlobe();
  }
  if (!detail) return;
  // Project both islands, lakes and river segments through the same camera.
  const c = surface;
  c.save();
  c.globalAlpha = opacity;
  c.fillStyle = '#103150';
  c.fillRect(0, 0, width, height);
  for (const [ring, kind] of geography) {
    c.beginPath();
    for (const pt of ring) {
      const [x, y] = project(pt);
      c.lineTo(x, y);
    }
    if (kind !== 'river') {
      c.closePath();
      c.fillStyle = kind === 'lake' ? '#103150' : '#28536a';
      c.fill();
    }
    c.lineWidth = kind === 'river' ? clamp(0.002 / scale, 1, 19) : 1.05;
    c.strokeStyle = kind === 'river' ? '#143956' : '#6d98a9';
    c.stroke();
  }
  // Choose a graticule step close to 85 screen pixels.
  const ideal = 85 / radius / rad;
  const step =
    10 ** Math.floor(Math.log10(ideal)) *
    ([1, 2, 5, 10].find((n) => n >= ideal / 10 ** Math.floor(Math.log10(ideal))) || 10);
  const extent = Math.max(width, height) / radius / rad;
  c.strokeStyle = '#c2ecff1a';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -Math.ceil(extent / step); i <= Math.ceil(extent / step); i++) {
    const a = Math.round(lat / step) * step + i * step,
      b = Math.round(lon / step) * step + i * step;
    for (const ends of [
      [
        [a, lon - extent],
        [a, lon + extent],
      ],
      [
        [lat - extent, b],
        [lat + extent, b],
      ],
    ]) {
      const [x, y] = project(unit(ends[0])),
        [u, v] = project(unit(ends[1]));
      c.moveTo(x, y);
      c.lineTo(u, v);
    }
  }
  c.stroke();
  c.restore();
}
function pathData(pts) {
  let str = '',
    fresh = true;
  for (const [x, y, vis] of pts) {
    if (!vis) {
      fresh = true;
      continue;
    }
    str += (fresh ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    fresh = false;
  }
  return str;
}
function overlay() {
  const global = scale > 0.055;
  const focus = selected >= 0 ? routes[selected] : null;
  const lakeTrip = selected >= 0 && stops(days[selected]).includes('lake');
  const used = new Map();
  routes.forEach((set, i) =>
    set.forEach((leg, j) => {
      if (!used.has(leg) || selected === i) used.set(leg, [i, j]);
    }),
  );
  const ordered = [...used.keys()].sort(
    (a, b) => Number(!!focus?.includes(a)) - Number(!!focus?.includes(b)),
  );
  let lines = '',
    hits = '',
    labels = '',
    plane = '';
  for (const path of ordered) {
    const [i, j] = used.get(path);
    const pts = path.arc.map(project),
      d = pathData(pts);
    if (!d || !pts.some(([x, y, v]) => v && x > -150 && y > -150 && x < width + 150 && y < height + 150))
      continue;
    if (focus && !focus.includes(path)) continue;
    const mode = path.mode;
    const dash = mode === 'car' ? '8 5' : mode === 'walk' ? '2 6' : 'none';
    const sw = global ? 2.8 : 3.5;
    const di = days[i].cards.findIndex((card) => [path.to, path.from].includes(card.id));
    lines +=
      '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      d +
      '" stroke="#10273c" stroke-width="' +
      (sw + 2.4) +
      '"/><path d="' +
      d +
      '" stroke="' +
      paint[mode] +
      '" stroke-dasharray="' +
      dash +
      '" stroke-width="' +
      sw +
      '"/></g>';
    hits +=
      '<path class="hit" data-day="' +
      i +
      '" data-leg="' +
      j +
      '" data-card="' +
      Math.max(0, di) +
      '" d="' +
      d +
      '" stroke-width="17" stroke="transparent" fill="none"/>';
    if (mode === 'air' && (selected >= 0 || path.from === 'hkg')) {
      const [x, y, v] = pts[57],
        a = pts[56],
        b = pts[58];
      if (v)
        plane =
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ') rotate(' +
          (Math.atan2(b[1] - a[1], b[0] - a[0]) / rad + 90) +
          ')"><path d="M0 -13 Q2 -13 2 -8 L2 -3 12 4 12 6 2 3 1.4 9 5 12 5 13 0 12 -5 13 -5 12 -1.4 9 -2 3 -12 6 -12 4 -2 -3 -2 -8 Q-2 -13 0 -13Z" stroke="#263647" stroke-width="1.3" fill="#ffe0a4"/></g>';
    }
  }
  const busy = [],
    prefer = selected >= 0 ? stops(days[selected]) : [];
  const ids = prefer.length
    ? [...days[selected].cards.map((c) => c.id), ...prefer]
    : global
      ? ['hkg', 'sp', 'shinjuku']
      : scale > 0.0011
        ? ['sp', 'otaru', 'cts', 'shinjuku', 'hnd', 'oishi', 'lake', 'hkg']
        : Object.keys(places);
  const points = [];
  for (const id of new Set(ids)) {
    const [x, y, vis] = project(vectors[id]);
    if (!vis || x < 3 || x > width - 3 || y < 3 || y > height - 3) continue;
    const mark = global && selected < 0 ? { hkg: '香港', sp: '札幌', shinjuku: '东京' }[id] : name(id);
    const tw = mark.length * 13 + 6,
      th = 19;
    const left = [x - tw - 10, y + 5],
      right = [x + 10, y + 5],
      above = [x - tw / 2, y - 14],
      below = [x - tw / 2, y + 25];
    const options = [
      ...(global && selected < 0 && id === 'shinjuku' ? [[x + 10, y + 12], below] : []),
      ...(global && selected < 0 && id === 'sp' ? [[x + 10, y - 4]] : []),
      ...(lakeTrip && id === 'shinjuku' ? [above] : []),
      ...(width < 520 && id === 'shrine' ? [[Math.max(3, x - tw + 6), y + 25]] : []),
      ...(width < 520 && id === 'maruyamaStation' ? [above] : []),
      ...(width < 520 && id === 'maruyama' ? [[x + 6, y + 29]] : []),
      ...(width < 520 && id === 'transfer' ? [above] : []),
      ...(['odori', 'hkg', 'oishi', 'shrine', 'shinagawa'].includes(id) ? [left, right] : [right, left]),
      above,
      below,
      [x + 10, y - 13],
      [x - tw - 10, y + 23],
      [x + 10, y + 26],
      [x - tw - 10, y - 17],
      [x - tw / 2, y - 36],
      [x - tw / 2, y + 47],
      [x + 10, y + 47],
      [x - tw - 10, y + 47],
    ];
    const candidate = options.find(
      ([a, b]) =>
        a >= 1 &&
        a + tw < width - 1 &&
        !(a + tw > width - 44 && Math.abs(b - height / 2) < 54) &&
        !(a + tw > width - 266 && b < 61) &&
        b > 15 &&
        b < height - 6 &&
        !busy.some(([u, v, w]) => a < u + w + 2 && a + tw > u - 2 && Math.abs(b - v) < th),
    );
    if (candidate) {
      const [a, b] = candidate;
      busy.push([a, b, tw]);
      labels += '<text x="' + (a + 2) + '" y="' + b + '">' + mark + '</text>';
    }
    const color = '#ffcc82';
    if (!points.some(([u, v]) => Math.hypot(u - x, v - y) < 5)) {
      points.push([x, y]);
      labels +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><circle r="10" fill="' +
        color +
        '" fill-opacity=".19"/><circle r="5" fill="' +
        color +
        '" stroke="#122c44" stroke-width="1.5"/><circle r="1.9" fill="#fff"/></g>';
    }
    const k = prefer.includes(id) ? selected : days.findIndex((d) => stops(d).includes(id));
    const card = days[k].cards.findIndex((c) => c.id === id);
    hits +=
      '<circle class="hit" data-day="' +
      k +
      '" data-card="' +
      Math.max(0, card) +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '" r="9" fill="transparent" style="pointer-events:all"/>';
  }
  // Fuji is a sight line from the lakeshore, never a stop on the rail or bus itinerary.
  if ((lakeTrip || selected < 0) && scale < 0.024) {
    const [x, y, v] = project(unit([35.3606, 138.7274]));
    if (v && x > 0 && x < width - 50 && y > 20 && y < height - 25) {
      labels +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><path d="M-9 6L-2 -6H2L9 6Z" fill="#c6e2ee" stroke="#113952" stroke-width="1.5"/><text x="13" y="5">富士山</text></g>';
    }
  }
  svg.innerHTML = lines + plane + labels + hits;
  const ruler = $('ruler');
  ruler.hidden = scale > 0.03;
  if (!ruler.hidden) {
    const km = (6371 / radius) * 88,
      base = 10 ** Math.floor(Math.log10(km));
    const length = base * [5, 2, 1].find((n) => n * base <= km);
    ruler.textContent = length >= 1 ? length + ' km' : Math.round(length * 1000) + ' m';
    ruler.style.width = (length * radius) / 6371 + 'px';
  }
}
function draw() {
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  surface.setTransform(dpr, 0, 0, dpr, 0, 0);
  surface.clearRect(0, 0, width, height);
  radius = Math.min(width, height) / (2 * scale);
  cy = height / 2 + (width < 500 ? 4 : -6);
  camera.top = cy / radius;
  camera.bottom = (cy - height) / radius;
  camera.right = width / (2 * radius);
  camera.left = -camera.right;
  camera.position.copy(unit([lat, lon])).multiplyScalar(4);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  base();
  overlay();
  placeCard();
}
function fit(ids) {
  const pts = ids.map(coord),
    ls = pts.map((p) => p[0]),
    gs = pts.map((p) => p[1]);
  const mid = (Math.max(...ls) + Math.min(...ls)) / 2,
    lng = (Math.max(...gs) + Math.min(...gs)) / 2;
  const extent = Math.max(
    (Math.max(...ls) - Math.min(...ls)) / (height * 0.59),
    ((Math.max(...gs) - Math.min(...gs)) * Math.cos(mid * rad)) / (width * 0.58),
  );
  return [mid, lng, Math.max(0.000009, (extent * rad * Math.min(width, height)) / 2)];
}
function target() {
  if (part) return fit(part);
  if (view === 'world') return width < 500 ? [32, 127, 1.23] : world;
  if (view === 'island') return island;
  if (view === 'tokyo') return fit(['oishi', 'hnd', 'shinagawa', 'shinjuku']);
  const flight = days[selected].legs.find((leg) => leg.mode === 'air');
  if (flight?.from === 'cts' && flight.to === 'hnd') return [39.33, 140.55, 0.119];
  if (flight?.from === 'hkg' || flight?.to === 'hkg')
    return [32.9, 127.5, Math.max(0.32, 0.36 * Math.min(1.1, width / height))];
  return fit(stops(days[selected]));
}
function fly() {
  cancelAnimationFrame(frame);
  const [a, b, s] = target(),
    start = performance.now(),
    origin = [lat, lon, scale];
  const dLon = ((((b - lon) % 360) + 540) % 360) - 180;
  function step(now) {
    const t = reduced.matches ? 1 : clamp((now - start) / 820, 0, 1),
      k = t * t * (3 - 2 * t);
    scale = origin[2] * (s / origin[2]) ** k;
    const ratio = Math.abs(s - origin[2]) < 1e-9 ? k : (scale - origin[2]) / (s - origin[2]);
    lat = origin[0] + (a - origin[0]) * ratio;
    lon = origin[1] + dLon * ratio;
    if (t === 1) lon = b;
    draw();
    frame = t < 1 ? requestAnimationFrame(step) : 0;
  }
  step(start);
}
function placeCard() {
  if (popup.hidden) return;
  const [x, y] = anchor || project(vectors[days[shown].cards[slide].id]);
  const w = popup.offsetWidth,
    h = popup.offsetHeight;
  const left = x + w + 18 < width ? x + 16 : x - w - 16;
  popup.style.left = clamp(left, 5, Math.max(5, width - w - 45)) + 'px';
  popup.style.top = clamp(y - h / 2, 48, Math.max(48, height - h - 30)) + 'px';
}
function card(i, index = 0, point = null) {
  shown = i;
  slide = index;
  anchor = point;
  const day = days[i],
    item = day.cards[index];
  const src = document.querySelectorAll('#day-' + (i + 1) + ' figure img')[index];
  popup.classList.toggle('hover', point !== null);
  const img = popup.querySelector('img');
  img.src = src.src;
  img.alt = src.alt;
  popup.querySelector('small').textContent = day.date + ' · ' + day.title;
  popup.querySelector('h3').textContent = name(item.id);
  popup.querySelector('p').textContent = item.text;
  $('next').hidden = day.cards.length === 1;
  $('next').textContent = '下一张  ' + (index + 1) + ' / ' + day.cards.length + '  →';
  popup.hidden = false;
  placeCard();
}
function hide() {
  popup.hidden = true;
  shown = -1;
  anchor = null;
}
function pressed(btn, on) {
  btn.setAttribute('aria-pressed', String(on));
}
function select(i, show = false, index = 0, mode = 'day') {
  hide();
  selected = i;
  view = mode;
  part = null;
  pressed($('world'), mode === 'world');
  pressed($('island'), mode === 'island');
  pressed($('tokyo'), mode === 'tokyo');
  buttons.forEach((btn, j) => pressed(btn, i === j));
  $('selected').hidden = i < 0;
  $('stops').replaceChildren();
  if (i >= 0) {
    const day = days[i];
    $('summary').textContent = day.date + ' · ' + day.title;
    $('overnight').textContent = day.stay ? '夜宿 ' + name(day.stay.id) + '附近' : '抵达香港机场';
    stops(day).forEach((id, j, ids) => {
      const b = document.createElement('button');
      b.textContent = name(id);
      b.title = '放大查看' + name(id);
      if (j) {
        const arrow = document.createElement('i');
        arrow.textContent = '→';
        $('stops').append(arrow);
      }
      b.onclick = (e) => {
        hide();
        const stop = day.cards.findIndex((c) => c.id === id);
        const neighbor = ids[j === 0 ? 1 : j - 1];
        part = [id, neighbor];
        // Pick only stops present in this day's itinerary when showing a local cluster.
        const area = [
          ['south', 'saka', 'canal', 'otaru'],
          ['cts', 'sp'],
          ['lake', 'oishi'],
          ['maruyamaStation', 'maruyama', 'shrine'],
          ['shinjuku', 'shinagawa', 'hnd'],
        ].find((group) => group.includes(id));
        if (area) {
          const local = area.filter((p) => ids.includes(p));
          if (local.length > 1) part = local;
        }
        [...$('stops').children].forEach((el) => {
          if (el.tagName === 'BUTTON') pressed(el, el === b);
        });
        fly();
        if (stop >= 0 && e.pointerType !== 'mouse') card(i, stop);
        revealMap();
      };
      $('stops').append(b);
    });
    if (show) card(i, index);
  }
  fly();
}
function revealMap() {
  const r = stage.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'center' });
}
buttons.forEach(
  (b, i) =>
    (b.onclick = (e) => {
      select(i, e.pointerType !== 'mouse');
      revealMap();
    }),
);
document.querySelectorAll('.locate').forEach(
  (b) =>
    (b.onclick = (e) => {
      select(+b.dataset.day, e.pointerType !== 'mouse');
      revealMap();
    }),
);
$('world').onclick = () => select(-1, false, 0, 'world');
$('island').onclick = () => select(-1, false, 0, 'island');
$('tokyo').onclick = () => select(-1, false, 0, 'tokyo');
$('close').onclick = hide;
$('next').onclick = () => card(shown, (slide + 1) % days[shown].cards.length);
$('expand').onclick = () => {
  hide();
  const expanded = topSection.classList.toggle('expanded');
  pressed($('expand'), expanded);
  $('expand').title = expanded ? '收起地图' : '展开地图';
  $('expand').setAttribute('aria-label', $('expand').title);
  if (!expanded) requestAnimationFrame(revealMap);
};
function manual() {
  cancelAnimationFrame(frame);
  frame = 0;
  hide();
  view = 'custom';
  pressed($('world'), false);
  pressed($('island'), false);
  pressed($('tokyo'), false);
}
function zoom(factor) {
  manual();
  scale = clamp(scale * factor, 0.000001, 2.3);
  draw();
}
$('plus').onclick = () => zoom(1 / 1.45);
$('minus').onclick = () => zoom(1.45);
stage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY / 440, -0.35, 0.35)));
  },
  { passive: false },
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!popup.hidden) hide();
    else if (topSection.classList.contains('expanded')) $('expand').click();
  }
  if (e.target !== stage) return;
  if (e.key === '+' || e.key === '=') zoom(0.75);
  if (e.key === '-') zoom(1.33);
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    manual();
    lat = clamp(lat + scale * 8 * ((e.key === 'ArrowUp') - (e.key === 'ArrowDown')), -89, 89);
    lon += scale * 8 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft'));
    draw();
  }
});
const pointers = new Map();
let drag;
function local(e) {
  const r = stage.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
function gap() {
  const [a, b] = pointers.values();
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
stage.addEventListener('pointerdown', (e) => {
  if (popup.contains(e.target) || e.button !== 0) return;
  const pos = local(e);
  pointers.set(e.pointerId, pos);
  stage.setPointerCapture(e.pointerId);
  drag = {
    start: pos,
    lat,
    lon,
    scale,
    radius,
    hit: e.target.closest('.hit')?.dataset,
    moved: pointers.size > 1,
  };
  if (drag.moved) {
    manual();
    drag.gap = gap();
  }
});
stage.addEventListener('pointermove', (e) => {
  const [x, y] = local(e);
  if (pointers.has(e.pointerId) && drag) {
    pointers.set(e.pointerId, [x, y]);
    if (pointers.size > 1) {
      scale = clamp((drag.scale * drag.gap) / Math.max(1, gap()), 0.000001, 2.3);
      draw();
      return;
    }
    const dx = x - drag.start[0],
      dy = y - drag.start[1];
    if (drag.moved || Math.hypot(dx, dy) > 4) {
      manual();
      drag.moved = true;
      lat = clamp(drag.lat + dy / drag.radius / rad, -89, 89);
      lon = drag.lon - dx / drag.radius / rad / Math.max(0.1, Math.cos(lat * rad));
      lon = (((lon % 360) + 540) % 360) - 180;
      draw();
    }
  } else if (e.pointerType === 'mouse' && !popup.contains(e.target)) {
    const hit = e.target.closest('.hit')?.dataset;
    if (hit && !frame) {
      if (shown !== +hit.day || slide !== +hit.card || !anchor) card(+hit.day, +hit.card, [x, y]);
      else {
        anchor = [x, y];
        placeCard();
      }
    } else if (anchor) hide();
  }
});
stage.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse' && anchor) hide();
});
function endDrag(e) {
  if (!pointers.delete(e.pointerId) || !drag) return;
  if (pointers.size) {
    drag = { start: [...pointers.values()][0], lat, lon, scale, radius, moved: true };
    return;
  }
  if (e.type === 'pointerup' && !drag.moved) {
    const hit = drag.hit;
    if (!hit) hide();
    else if (e.pointerType === 'mouse') {
      if (selected !== +hit.day) select(+hit.day);
      else card(selected, +hit.card, local(e));
    } else if (selected === +hit.day) card(selected, +hit.card);
    else select(+hit.day, true, +hit.card);
  }
  drag = null;
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  renderer?.setSize(width, height, false);
  surface.canvas.width = width * dpr;
  surface.canvas.height = height * dpr;
  if (view !== 'custom' && !frame) [lat, lon, scale] = target();
  draw();
}
new THREE.TextureLoader().load(
  '../assets/atlas.webp',
  (map) => {
    texture = map;
    init();
    $('mapstatus').hidden = true;
    new ResizeObserver(resize).observe(stage);
    resize();
  },
  () => {
    $('mapstatus').textContent = '地球贴图未能载入，完整行程和费用可在下方阅读。';
  },
);
