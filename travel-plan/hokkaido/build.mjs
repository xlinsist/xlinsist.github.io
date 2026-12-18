// Run with Node 22.7+ to regenerate the page. Pass an output path for a portable copy.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { days, places, expenses, nights } from './plan.js';
const output = process.argv[2] && resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');
const credits = JSON.parse(read('credits.json'));
const total = expenses.reduce((sum, row) => sum + row[2], 0);
const money = (n) => '¥' + n.toLocaleString('zh-CN');
const name = (id) => places[id][0];
const stops = (d) => [d.legs[0].from, ...d.legs.map((l) => l.to)];
let last = 'hkg';
for (const [i, day] of days.entries()) {
  assert.equal(day.date, '02.' + String(i + 8).padStart(2, '0'));
  for (const leg of day.legs) {
    assert.equal(last, leg.from);
    assert.ok(places[leg.to] && leg.how && leg.minutes);
    last = leg.to;
  }
  assert.equal(last, day.stay?.id ?? 'hkg');
  for (const c of day.cards) assert.ok(stops(day).includes(c.id) && credits[c.file]);
}
assert.equal(last, 'hkg');
assert.equal(nights('sp'), 4);
assert.equal(nights('shinjuku'), 2);
assert.equal(days.length, 7);

const icon = (d, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const bed = icon('<path d="M3 19V5m0 12h18v2m0-2v-5q0-2-2-2h-7v7M3 13h9"/><circle cx="7.5" cy="9" r="2"/>');
const pin = icon(
  '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',
  16,
);
const flake = icon(
  Array.from(
    { length: 6 },
    (_, i) => `<path transform="rotate(${i * 60} 12 12)" d="M12 12V1m-3 3 3 3 3-3"/>`,
  ).join(''),
  26,
);
const expand = icon('<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>');
const printer = icon('<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/>');
const link = (href, text) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${text}</a>`;
function row(day, i) {
  const { date, lunar, title, stay, legs, cards } = day;
  const story = day.schedule
    ? `<div class="schedule">${day.schedule.map(([time, text]) => `<p><strong>${time}</strong>${text}</p>`).join('')}</div>`
    : `<p>${day.story}</p>`;
  const photo = cards
    .map(
      ({ file, id }, idx) =>
        `<img src="photos/${file}" alt="${credits[file].place}" data-stop="${id}" ${idx ? 'hidden' : ''}>`,
    )
    .join('');
  return `<article class="day" id="day-${i + 1}">
 <div class="when"><span>DAY 0${i + 1}</span><b>${date}</b><small>周${'一二三四五六日'[i]} · 正月${lunar}</small></div>
 <div class="body"><div class="day-heading"><h3>${title}</h3><button class="locate" data-day="${i}">${pin}看路线</button></div>
 ${story}
 <ol class="hops"><li data-stop="${legs[0].from}">${name(legs[0].from)}</li>${legs.map((l) => `<li data-stop="${l.to}"><span>${l.how} ${l.minutes}</span>${name(l.to)}</li>`).join('')}</ol>
 <p class="bed">${stay ? bed : pin}${stay ? '住宿 · ' + name(stay.id) + ' · ' + stay.name : '回到' + name(legs.at(-1).to) + ' · 当晚不订房'}</p></div>
 <figure>${photo}</figure>
 <p class="tip">${day.tip}</p></article>`;
}

const page = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>北海道 · 香港往返七日冬旅｜2027 春节旅行手记</title>
<meta name="theme-color" content="#0a1c32"><link rel="icon" href="data:,"><link rel="stylesheet" href="guide.css"></head>
<body>
<noscript><style>.map,.days-nav,.locate,#print{display:none}.layout{display:block}</style></noscript>
<header><div class="wrap top">
<a class="brand" href="#route">${flake}冬季旅行手记<span>TRAVEL PLAN</span></a>
<nav aria-label="页内导航"><a href="#route">路线地图</a><a href="#days">每日行程</a><a href="#budget">旅行费用</a><button id="print" aria-label="打印攻略" title="打印或存为 PDF">${printer}</button></nav>
</div></header>
<main>
<section class="hero" id="route" aria-label="北海道七日旅行路线">
<div class="wrap layout"><div class="intro">
<div class="date">2027.02.08 <i></i> 02.14 <span>正月初三出发</span></div>
<h1>北海道</h1><div class="latin" lang="en">Hokkaido</div>
<p>在札幌看雪祭，沿小樽运河寻雪灯。<br>回程在东京住两晚，去河口湖看富士山。</p>
<div class="stats"><div><b>7</b> 天 <b>6</b> 晚<small>香港机场往返</small></div><div><b>2</b> 人<small>同住一间</small></div><div><b>${money(total / 2)}</b><small>人均预算 · 人民币</small></div></div>
</div>
<div class="map">
<div id="stage" tabindex="0" role="region" aria-label="三维路线地球，可拖动、双指缩放，方向键旋转，加减号缩放">
<canvas id="earth" aria-hidden="true"></canvas><canvas id="land" aria-hidden="true"></canvas><svg id="routes" aria-hidden="true"></svg>
<div id="mapstatus" role="status">正在展开路线地图…</div>
<aside id="popup" hidden><img alt=""><button id="close" aria-label="关闭景点卡">×</button><div class="info"><small></small><h3></h3><p></p><button id="next"></button></div></aside>
</div>
<div class="ruler" id="ruler" hidden></div><div class="toolbar">
<div class="switch"><button id="world" aria-pressed="true">全程</button><button id="island" aria-pressed="false">北海道</button><button id="tokyo" aria-pressed="false">东京近郊</button></div>
<button id="expand" aria-pressed="false" title="展开地图" aria-label="展开地图">${expand}</button></div>
<div class="zoom"><button id="plus" aria-label="放大">＋</button><button id="minus" aria-label="缩小">−</button></div>
<div class="legend"><span>航班</span><span>铁路</span><span>巴士</span><span>步行</span></div>
<small class="gesture">拖动旋转 · 滚轮缩放 · 悬停看照片</small>
</div>
<div class="days-nav" role="group" aria-label="按日期查看路线">${days.map((d, i) => `<button data-day="${i}" aria-pressed="false"><span>D${i + 1}<time datetime="2027-${d.date.replace('.', '-')}">${d.date}</time></span>${d.title}</button>`).join('')}</div>
<div id="selected" hidden><div id="summary" aria-live="polite"></div><div id="stops"></div><span id="overnight"></span></div>
</div>
</section>
<section id="days" class="paper wrap">
<div class="section-title"><div><small>ITINERARY</small><h2>每天怎么走</h2></div><span>札幌 ${nights('sp')} 晚 <i>→</i> 东京新宿 ${nights('shinjuku')} 晚</span></div>
${days.map(row).join('\n')}
<aside class="practical"><h3>订票前先看这三件事</h3>
<p><strong>三段机票</strong>　先查多程国际票，2 月 8 日香港（HKG）直飞新千岁（CTS），2 月 14 日东京羽田（HND）直飞香港。另查 2 月 12 日新千岁飞羽田的国内单程票，尽量选中午前后的航班。三段分别核对行李额。</p>
<p><strong>两处雪景</strong>　札幌雪祭和小樽雪灯之路安排在 9、10 日。JR 指日本铁路，机场和小樽段可买普通车票或刷交通 IC 卡。出门前看列车运行情况，具体亮灯时间以当届公告为准。</p>
<p><strong>河口湖往返</strong>　2 月 13 日是周六，尽早订好「富士回游」往返指定席。上车前看清车厢标识，坐开往河口湖的车厢。若售罄，可改乘新宿高速巴士总站直达河口湖站的巴士，单程约 2 小时，雪天可能延误。出发前查能见度、运行公告和退改条件。</p>
<div class="links">${link('https://www.snowfes.com/news/948.html', '札幌雪祭')}${link('https://otaru.gr.jp/event/yukiakari2027', '小樽雪灯之路')}${link('https://www.jrhokkaido.co.jp/global/cn/', 'JR 北海道')}${link('https://www.fujikyu-railway.jp/fujikaiyuu/', '富士回游')}${link('https://bus.fujikyu.co.jp/fujitour/kawaguchiko/', '河口湖周游巴士')}${link('https://bus.fujikyu.co.jp/highway/fujisan/shinjuku-kawaguchiko', '新宿高速巴士')}</div></aside>
</section>
<section id="budget" class="paper wrap">
<div class="section-title"><div><small>TRAVEL BUDGET</small><h2>这趟要花多少</h2></div><span>人民币 CNY</span></div>
<p>预算从香港机场出发算到回抵香港机场。两人同行，6 晚均同住一间房，平摊房费。机票、住宿和交通为春节规划估算，尚未实时询价。</p>
<table><thead><tr><th scope="col">费用项目</th><th scope="col">估算依据</th><th scope="col">两人合计</th><th scope="col">每人分摊</th></tr></thead>
<tbody>${expenses.map(([label, basis, n]) => `<tr><th scope="row">${label}</th><td>${basis}</td><td>${money(n)}</td><td>${money(n / 2)}</td></tr>`).join('')}</tbody>
<tfoot><tr><th colspan="2" scope="row">七天合计</th><td>${money(total)}</td><td>${money(total / 2)}</td></tr></tfoot></table>
<p class="footnote">若取消河口湖一日游，扣除该日往返交通后两人约 ${money(total - expenses.find(([item]) => item === '河口湖一日交通')[2])}，替代活动和退改费另计。不含香港机场以外的接送、购物及延误产生的额外费用。车程为参考，不含通关、候车或游玩时间，地图仅作路线示意。</p>
<p class="credit print-credit">照片按版面裁切，沿用原许可。 ${days
  .map((d, i) => {
    const c = credits[d.cards[0].file];
    return `D${i + 1} ${link(c.source_url, c.author)} · ${link(c.license_url, c.license)}`;
  })
  .join('　')}</p>
<details><summary>版权信息</summary>
<p>照片来自 Wikimedia Commons，按版面裁切并沿用原许可。</p>
<ul>${Object.values(credits)
  .map((c) => `<li>${link(c.source_url, c.place)} · ${c.author} · ${link(c.license_url, c.license)}</li>`)
  .join('')}</ul>
<p>地球使用 Three.js、NASA Blue Marble 与 Natural Earth 图资。北海道和本州海岸线、丰平川及隅田川示意线由${link('https://nlftp.mlit.go.jp/ksj/', '日本国土交通省国土数值信息')}行政区域数据加工，采用 ${link('https://github.com/smartnews-smri/japan-topography', 'SmartNews')}、${link('https://github.com/niiyz/JapanCityGeoJson', 'JapanCityGeoJson')} 整理版。湖泊据该省湖沼数据及 ${link('https://github.com/hakobera-ss/lake-and-dam', 'hakobera-ss')} 整理版筛选简化，${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}。</p></details>
</section></main>
<footer><div class="wrap"><span>冬季旅行手记　/　北海道 · 2027</span><a href="#route">返回地图 ↑</a></div></footer>
<script>document.getElementById('print').onclick=()=>window.print()</script>
<script type="module" src="map.js"></script></body></html>`;
writeFileSync('index.html', page);
if (output) {
  const uri = (path, mime) => 'data:' + mime + ';base64,' + readFileSync(path).toString('base64');
  const js = read('map.js').replace(
    /from '(.+?\.m?js)'/g,
    (_, path) => "from '" + uri(path, 'text/javascript') + "'",
  );
  const html = page
    .replace('<link rel="stylesheet" href="guide.css">', () => '<style>' + read('guide.css') + '</style>')
    .replace(
      '<script type="module" src="map.js"></script>',
      () => '<script type="module">/*' + read('../assets/three-LICENSE.txt') + '*/\n' + js + '</script>',
    )
    .replace(/(photos\/[-\w]+\.(?:webp|jpg)|\.\.\/assets\/atlas\.webp)/g, (p) =>
      uri(p, p.endsWith('jpg') ? 'image/jpeg' : 'image/webp'),
    );
  writeFileSync(output, html);
  console.log('Offline HTML', output, html.length);
}
