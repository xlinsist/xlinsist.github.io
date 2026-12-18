import { itineraries } from './itineraries.js';
import { destinations, groups } from './destinations.js';
import { photos } from './credits.js';
const $ = (s) => document.querySelector(s);
const detail = $('#detail'),
  credits = $('#credits'),
  places = $('#places');
const money = (n) => '¥' + n.toLocaleString('zh-CN');
let selected = null,
  focusGlobe = () => {};
const covers = ['tromso', 'moscow', 'sydney', 'hokkaido'];
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const costTypes = { flight: '往返机票', fare: '地面交通', room: '住宿', food: '餐饮', admission: '门票及体验' };
function renderItinerary(destination) {
  const plan = itineraries[destination.id];
  const sums = Object.fromEntries(Object.keys(costTypes).map(key =>
    [key, plan.days.reduce((total, day) => total + day[key], 0)]));
  const total = Object.values(sums).reduce((a,b) => a+b, plan.reserve);
  const nights = plan.days.filter(day => day.room > 0).length;
  const costRows = plan.days.map((day,index) => {
    const subtotal = Object.keys(costTypes).reduce((a,key) => a + day[key], 0);
    return `<section class="cost-day"><h4>第 ${index+1} 天 · ${escape(day.title)}</h4>
      <dl>${day.flight ? `<dt>${day.domestic ? '日本国内机票' : '国际机票'}</dt><dd>${money(day.flight)}</dd>` : ''}
      <dt>当日地面交通</dt><dd>${money(day.fare)}</dd>
      <dt>过夜 · ${escape(day.stay)}</dt><dd>${money(day.room)}</dd>
      <dt>餐饮 · ${escape(day.meal)}</dt><dd>${money(day.food)}</dd>
      <dt>游玩 · ${escape(day.activity)}</dt><dd>${money(day.admission)}</dd></dl>
      ${day.extra ? `<p class="optional">可选自费 · ${escape(day.extra)}，两人另加 ${money(day.extraCost)}</p>` : ''}
      <p class="subtotal">当天合计 <strong>${money(subtotal)}</strong></p></section>`;
  }).join('');
  return `<h3>建议 ${plan.days.length} 天 · ${nights} 晚酒店</h3><p>${escape(plan.reason)}</p><p>${escape(destination.factor)}</p>
    <h3>两人花多少</h3><div class="price">约 ${money(total)}</div>
    <p>人民币双人规划估算，含一间双人房。春节实际机票、房价与门票待查，日期和班次确定后可替换估值。${escape(plan.flightNote || '去程和返程机票按往返价分摊。')}</p>
    <dl class="trip-costs">${Object.entries(costTypes).map(([key,label]) => `<dt>${label}</dt><dd>${money(sums[key])}</dd>`).join('')}
    <dt>${escape(plan.reserveLabel || '签证及保险预留（全程一次）')}</dt><dd>${money(plan.reserve)}</dd></dl>
    <p>合计含逐日基础项目与办证保险预留。可选自费项目、购物另计。团费含车的项目统一计入游玩。${destination.id === 'north-island' ? '自驾日的交通含租车、基础保险及油费预留。' : ''}</p>
    <details><summary>按天查看费用明细</summary>${costRows}</details>
    <h3>逐日行程表</h3>${plan.days.map((day, index) => `
      <section class="trip-day"><h4>第 ${index + 1} 天 · ${escape(day.title)}</h4>
      <p>${escape(day.transport)}。</p>
      ${day.highlight ? `<p>${escape(day.highlight)}</p>` : ''}</section>`).join('')}`;
}
const guideLinks = {
  baikal: '查看广州出发的贝加尔湖七日攻略',
  hokkaido: '查看香港出发的北海道七日攻略',
};
function openPlace(d) {
  const guide = guideLinks[d.id] ? `<p><a href="./${d.id}/">${guideLinks[d.id]} →</a></p>` : '';
  $('#content').innerHTML =
    `<img class="cover" alt="${escape(photos[d.id].caption)}" src="./assets/${d.id}.webp"><div class="body"><small>${d.country} · ${d.theme}</small><h2 id="placeTitle">${d.name}</h2><p>${d.intro}</p>${guide}<ul>${d.activities.map((a) => '<li>' + a + '</li>').join('')}</ul>${d.note.trim() ? '<p class="note">' + escape(d.note) + '</p>' : ''}${renderItinerary(d)}</div>`;
  detail.setAttribute('aria-labelledby', 'placeTitle');
  detail.showModal();
  detail.scrollTop = 0;
}
function choose(index) {
  selected = index;
  focusGlobe(index);
  document
    .querySelectorAll('.group')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
  places.replaceChildren();
  places.hidden = index === null;
  if (index === null) return;
  const heading = document.createElement('h3');
  heading.textContent = groups[index].name;
  places.append(heading);
  for (const d of destinations.filter((v) => v.group === index)) {
    const b = document.createElement('button');
    b.innerHTML = `${d.name}<small>${d.theme}</small>`;
    b.onclick = () => openPlace(d);
    places.append(b);
  }
  places.scrollIntoView({
    block: 'nearest',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}
groups.forEach((g, i) => {
  const b = document.createElement('button');
  b.className = 'group';
  b.style.setProperty('--color', g.color);
  b.setAttribute('aria-pressed', 'false');
  b.setAttribute('aria-controls', 'places');
  b.innerHTML = `<img class="thumb" alt="" src="./assets/${covers[i]}.webp"><span class="group-body"><strong>${g.name}</strong><small>${g.places}</small><span class="arrow" aria-hidden="true">↗</span></span>`;
  b.onclick = () => choose(selected === i ? null : i);
  $('#groups').append(b);
});
$('#reset').onclick = () => choose(null);
for (const modal of [detail, credits]) {
  modal.querySelector('.close').onclick = () => modal.close();
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });
}
$('#creditsButton').onclick = () => credits.showModal();
$('#sources').innerHTML =
  '<p>照片已缩放并转为 WebP。各照片的授权及出处如下。</p>' +
  destinations
    .map((d) => {
      const p = photos[d.id];
      return `<p><strong>${d.name}</strong> · ${p.caption}<br>${p.author} · <a href="${p.licenseURL}">${p.license}</a> · <a href="${p.source}">照片来源</a></p>`;
    })
    .join('') +
  '<p>地图边界采用 Natural Earth 公共领域数据。地表纹理基于 NASA Blue Marble。3D 渲染使用 Three.js（MIT）。</p>';
function fallback() {
  $('#globe').classList.add('static-map');
  $('#hint').textContent = '从下方选择体验和地点';
  $('#reset').hidden = true;
}
try {
  const { createGlobe } = await import('./globe.js');
  focusGlobe = createGlobe(openPlace, fallback);
  if (selected !== null) focusGlobe(selected);
} catch {
  fallback();
}
