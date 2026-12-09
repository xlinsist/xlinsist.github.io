import * as THREE from '../assets/three.module.js';
import {shore} from './lake.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), overlay = $('overlay'), popup = $('popup');
const points = {
  CAN:[23.39,113.30], IKT:[52.27,104.39], city:[52.29,104.28],
  bay:[53.03,106.89], landing:[53.03,106.97], village:[53.193,107.34],
  brothers:[53.385,107.73], cape:[53.41,107.79], ogoy:[53.129,106.99],
  lake:[53.55,108.15], rock:[53.204,107.341], smallSea:[53.16,107.15]
};
const flight=['CAN','IKT','city'];
const transfer=['city',[52.81,104.76],[52.99,106.02],'bay','landing','village'];
const roundTrip=outbound=>outbound.concat(outbound.slice(0,-1).reverse());
const routes = [
  {name:'广州 → 伊尔库茨克',view:'world',path:flight,cards:[['基洛夫广场','square','抵达早可从市中心散步到安加拉河岸。']]},
  {name:'伊尔库茨克 → 奥利洪岛',view:'road',path:transfer,cards:[['进岛接驳','ride','经萨休尔塔过湖，再乘车到胡日尔。图为当地冬季用车。']]},
  {name:'奥利洪岛北线',view:'north',path:roundTrip(['village',[53.30,107.55],'brothers','cape']),cards:[['合波角','khoboy','沿北岸经过三兄弟岩，到岛的北端看岬角。图为无冰季地貌。'],['湖冰纹理','ice','冰况允许时，留意岬角沿途的冰裂纹。图为贝加尔湖冰面。']]},
  {name:'奥利洪岛南线',view:'south',path:roundTrip(['village','smallSea','ogoy']),cards:[['小海沿岸冰挂','frost','向导按冰况选停靠点，观察岸边凝结的冰挂。'],['奥戈伊岛','ogoy','仅在过冰线路开放时前往，岛端岩角伸入小海。']]},
  {name:'奥利洪岛自由活动',view:'walk',path:roundTrip(['village',[53.199,107.337],'rock']),cards:[['萨满岩','shamanka','从胡日尔走到布尔汗角，在岸上等日落。图为无冰季地貌。']]},
  {name:'奥利洪岛 → 伊尔库茨克',view:'road',path:transfer.slice().reverse(),cards:[['130 街区','city','回到伊尔库茨克后，在木屋街区吃晚餐。']]},
  {name:'伊尔库茨克 → 广州',view:'world',path:flight.slice().reverse(),cards:[['伊尔库茨克 → 广州','square','从市中心乘车到机场，搭机返回广州。图为出发地市中心。']]}
];
const photos = Object.fromEntries(['square','ride','khoboy','frost','ogoy','shamanka','city'].map(n=>[n,'photos/'+n+'.webp']));
photos.ice='../assets/baikal.webp';
const presets={world:[39,110,1.04],road:[52.79,105.88,.033],north:[53.31,107.56,.0057],south:[53.16,107.16,.0036],walk:[53.199,107.339,.00016],island:[53.23,107.33,.0086]};
const labels={CAN:'广州',IKT:'伊尔库茨克',city:'伊尔库茨克',lake:'贝加尔湖',bay:'萨休尔塔',village:'胡日尔',cape:'合波角',ogoy:'奥戈伊岛',rock:'萨满岩',brothers:'三兄弟岩'};
let view='world', [lat,lon,scale]=presets.world, active=-1, slide=0, anchor=null, drag=null;
const radians=Math.PI/180;
function position([a,b]){
  return new THREE.Vector3(Math.cos(a*radians)*Math.cos(b*radians),Math.sin(a*radians),-Math.cos(a*radians)*Math.sin(b*radians));
}
let renderer,globe,light,frame=0,preferred=0;
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,8);
function setup(){
  try {
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    $('earth').append(renderer.domElement);
    const material=new THREE.MeshStandardMaterial({color:0xc1d5ce,roughness:1});
    globe=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),material);
    light=new THREE.DirectionalLight(0xffefd7,2);
    scene.add(globe,light,new THREE.AmbientLight(0xffffff,1.7));
    new THREE.TextureLoader().load('../assets/atlas.webp',texture=>{
      texture.colorSpace=THREE.SRGBColorSpace;material.map=texture;material.needsUpdate=true;draw();
    });
    renderer.domElement.addEventListener('webglcontextlost',()=>{renderer=null;draw()});
  } catch { renderer=null; }
}
function project(coord){
  const pt=position(coord),visible=pt.dot(camera.position)>0;
  pt.project(camera);
  return [(pt.x+1)*stage.clientWidth/2,(1-pt.y)*stage.clientHeight/2,visible];
}
const pathData = pts => pts.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
function routePoints(r){
  const pts=r.path.map(p=>points[p]||p), output=[];
  for(let j=1;j<pts.length;j++){
    const a=pts[j-1],b=pts[j];
    for(let k=0;k<=24;k++){
      const t=k/24;
      const lng=a[1]+(b[1]-a[1])*t;
      const projected=project([a[0]+(b[0]-a[0])*t,lng]);
      if(projected[2])output.push(projected);
    }
  }
  return output;
}
function draw(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  camera.top=scale;camera.bottom=-scale;camera.right=scale*w/h;camera.left=-camera.right;
  camera.position.copy(position([lat,lon])).multiplyScalar(4);camera.lookAt(0,0,0);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  if(renderer){
    renderer.setSize(w,h,false);light.position.copy(camera.localToWorld(new THREE.Vector3(-2,3,3)));renderer.render(scene,camera);
  }
  let svg='';
  if(!renderer)svg='<circle cx="'+w/2+'" cy="'+h/2+'" r="'+h/(2*scale)+'" fill="#345a60" stroke="#a4c7be"/>';
  if(project(points.lake)[2]){
    const lake=shore.map(ring=>pathData(ring.map(([x,y])=>project([y,x])))+'Z').join('');
    svg+='<path d="'+lake+'" fill-rule="evenodd" fill="#174854" stroke="#7da9a3" stroke-width="'+Math.min(1.1,.04/scale)+'"/>';
  }
  let hits='';
  const order=routes.map((_,i)=>i).reverse().filter(i=>i!==preferred);
  order.push(preferred);
  for(const i of order){
    const r=routes[i];
    const pts=routePoints(r);if(pts.length<2)continue;
    const d=pathData(pts),color=i===active?'#ffdb91':r.view==='world'?'#eab97b':r.view==='road'?'#b0ded5':'#eef8e8';
    const dash=r.view==='road'?'stroke-dasharray="5 3"':'';
    svg+='<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+(active===i?4:2)+'" '+dash+'/>';
    hits+='<path class="hit" data-i="'+i+'" d="'+d+'" fill="none" stroke="transparent" stroke-width="12"/>';
  }
  const ids=scale>.075?['CAN','IKT','lake']:scale>.013?['city','bay','village','lake']:scale>.001?['cape','ogoy','village','brothers']:['rock','village'];
  for(const id of ids){
    const [x,y,visible]=project(points[id]);if(!visible)continue;
    if(x<0||x>w||y<0||y>h)continue;
    const dy=id==='brothers'||id==='bay'||id==='IKT'?18:-7;
    svg+='<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#f7d9a8"/><text x="'+Math.max(4,Math.min(w-65,x+6))+'" y="'+(y+dy)+'">'+labels[id]+'</text>';
  }
  overlay.innerHTML=svg+hits;
  placePopup();
}
function placePopup(){
  if(active<0||popup.hidden)return;
  const pts=routePoints(routes[active]);
  const [x,y]=anchor||pts[Math.floor(pts.length/2)]||[0,0];
  popup.style.left=Math.max(3,Math.min(stage.clientWidth-popup.offsetWidth-3,x+12))+'px';
  popup.style.top=Math.max(3,Math.min(stage.clientHeight-popup.offsetHeight-3,y-popup.offsetHeight/2))+'px';
}
function showCard(){
  const r=routes[active],[title,img,caption]=r.cards[slide];
  $('photo').src=photos[img];$('photo').alt=title;$('spot').textContent=title;$('caption').textContent=caption;
  $('carddate').textContent='02.'+String(active+8).padStart(2,'0')+' · '+r.name;
  $('next').hidden=r.cards.length<2;$('next').textContent='下一张 '+(slide+1)+' / '+r.cards.length+' →';
  popup.hidden=false;
}
function setView(name){
  cancelAnimationFrame(frame);
  view=name;
  const [a,b,z]=presets[name], startLat=lat, startLon=lon, startScale=scale;
  const dLon=((b-startLon+540)%360+360)%360-180;
  const start=performance.now(), duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:900;
  function step(now){
    const t=duration?Math.min(1,(now-start)/duration):1;
    const ease=t*t*(3-2*t);
    scale=startScale*Math.pow(z/startScale,ease);
    const pan=z===startScale?ease:(scale-startScale)/(z-startScale);
    lat=startLat+(a-startLat)*pan;lon=startLon+dLon*pan;
    draw();
    frame=t<1?requestAnimationFrame(step):0;
  }
  step(start);
  $('overview').setAttribute('aria-pressed',name==='world');$('island').setAttribute('aria-pressed',name==='island');
}
const buttons=routes.map((r,i)=>{
  const b=document.createElement('button');b.textContent=r.name;b.setAttribute('aria-pressed','false');
  b.onclick=e=>{
    preferred=i;
    if(e.pointerType==='mouse'){setView(routes[i].view);closeCard()}
    else activate(i,true);
  };document.querySelector('.segments').append(b);return b;
});
function activate(i,focus=false,point=null){
  popup.classList.toggle('hover-card',!focus);
  if(focus)setView(routes[i].view);
  active=i;anchor=point;slide=0;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));showCard();draw();
}
function closeCard(){active=-1;popup.hidden=true;buttons.forEach(b=>b.setAttribute('aria-pressed','false'));draw()}
$('overview').onclick=()=>{setView('world');closeCard()};$('island').onclick=()=>{setView('island');closeCard()};
$('close').onclick=closeCard;$('next').onclick=()=>{slide=(slide+1)%routes[active].cards.length;showCard();placePopup()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCard()});
function local(e){const b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
stage.addEventListener('pointerdown',e=>{
  if(popup.contains(e.target)||e.button!==0)return;
  cancelAnimationFrame(frame);
  drag={id:e.pointerId,start:local(e),lat,lon,moved:false,route:e.target.dataset.i};stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
  const [x,y]=local(e);
  if(drag){
    const dx=x-drag.start[0],dy=y-drag.start[1];
    if(Math.hypot(dx,dy)>5||drag.moved){
      drag.moved=true;const speed=scale*100/stage.clientHeight;
      lon=drag.lon-dx*speed/Math.max(.2,Math.cos(lat*radians));lat=Math.max(-85,Math.min(85,drag.lat+dy*speed));closeCard();
    }
  }else if(e.pointerType==='mouse'){
    syncHover(e);
  }
});
function syncHover(e){
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('#overlay .hit');
  if(hit){
    const i=Number(hit.dataset.i);
    if(i!==active || !popup.classList.contains('hover-card'))activate(i,false,local(e));
  }else if(active>=0)closeCard();
}
stage.addEventListener('pointerleave',e=>{
  if(e.pointerType==='mouse' && active>=0)closeCard();
});
stage.addEventListener('pointerup',e=>{
  if(!drag)return;
  if(!drag.moved&&drag.route!==undefined){
    const i=Number(drag.route);
    if(e.pointerType==='mouse'){
      if(view===routes[i].view && active===i && routes[i].cards.length>1){
        slide=(slide+1)%routes[i].cards.length;showCard();placePopup();
      }else{setView(routes[i].view);closeCard()}
      syncHover(e);
    }else activate(i,true);
  }else if(!drag.moved && active>=0)closeCard();
  drag=null;
});stage.addEventListener('pointercancel',()=>drag=null);
function zoom(factor){
  cancelAnimationFrame(frame);
  scale=Math.max(.00005,Math.min(2,scale*factor));
  anchor=null;
  draw();
}
$('smaller').onclick=()=>zoom(1.4);
$('larger').onclick=()=>zoom(1/1.4);
stage.addEventListener('wheel',event=>{
  if(popup.contains(event.target))return;
  event.preventDefault();
  zoom(Math.exp(Math.max(-1,Math.min(1,event.deltaY/120))*.20));
  if(matchMedia('(hover:hover)').matches)syncHover(event);
},{passive:false});
$('expand').onclick=()=>{
  const expanded=document.querySelector('.hero').classList.toggle('expanded');
  $('expand').setAttribute('aria-pressed',expanded);
  $('expand').textContent=expanded?'收起地图':'展开地图';
  if(expanded)document.querySelector('.atlas').scrollIntoView({block:'start'});
};
setup();new ResizeObserver(draw).observe(stage);draw();
