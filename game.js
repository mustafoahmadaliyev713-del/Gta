const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a);
const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.setSize(innerWidth,innerHeight);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;document.body.prepend(R.domElement);
const S=new THREE.Scene();S.fog=new THREE.Fog(0xbdd8ee,60,190);
const C=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
onresize=()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};
function tex(w,h,f,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=8;return t}
const noise=(bg,cs,rx,ry)=>tex(256,256,g=>{g.fillStyle=bg;g.fillRect(0,0,256,256);for(let i=0;i<7000;i++){g.fillStyle=cs[i%cs.length];g.fillRect(rnd(0,256),rnd(0,256),2,2)}},rx,ry);
const MC={};const M=(c,r=.8,m=0)=>MC[c+'_'+r+'_'+m]||(MC[c+'_'+r+'_'+m]=new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:r,metalness:m}));
const G={};const geo=(k,f)=>G[k]||(G[k]=f());
function add(g,m,x,y,z,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(p||S).add(o);return o}
const B=(w,h,d,c,x,y,z,p)=>add(geo('b'+[w,h,d],()=>new THREE.BoxGeometry(w,h,d)),typeof c=='object'?c:M(c),x,y,z,p);
const Cy=(a,b,h,c,x,y,z,p)=>add(geo('c'+[a,b,h],()=>new THREE.CylinderGeometry(a,b,h,14)),typeof c=='object'?c:M(c),x,y,z,p);
const Sp=(r,c,x,y,z,p)=>add(geo('s'+r,()=>new THREE.SphereGeometry(r,14,10)),typeof c=='object'?c:M(c),x,y,z,p);
/* sky, light */
add(new THREE.SphereGeometry(300,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,map:tex(8,256,g=>{const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'#2f6fc4');l.addColorStop(.45,'#bfe0f7');l.addColorStop(1,'#bfe0f7');g.fillStyle=l;g.fillRect(0,0,8,256)})}),0,0,0).castShadow=false;
S.add(new THREE.HemisphereLight(0xcfe6ff,0x6a5a40,.6));
const sun=new THREE.DirectionalLight(0xffe0b0,1.7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:120});S.add(sun,sun.target);
const clouds=[];for(let i=0;i<16;i++){const c=new THREE.Group();c.position.set(rnd(-180,180),rnd(45,70),rnd(-180,180));S.add(c);for(let j=0;j<6;j++){const p=new THREE.Mesh(geo('cl',()=>new THREE.SphereGeometry(4,10,8)),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,fog:false}));p.position.set(j*3.5-9,rnd(-1,1),rnd(-2,2));p.scale.set(rnd(.8,1.5),rnd(.4,.8),1);c.add(p)}clouds.push(c)}
/* ground and roads */
function plane(w,d,t,x,y,z){const o=add(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:t,roughness:.92}),x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o}
plane(400,400,noise('#6e8f42',['#5c7d35','#85a552','#8a7a4c'],60,60),0,0,0);
const asphalt=noise('#45464b',['#37383c','#57585e','#2f3033'],3,60);
plane(10,240,asphalt,0,.02,0);plane(10,240,asphalt,0,.025,0).rotation.z=Math.PI/2;
for(const s of[-6.2,6.2]){const t=noise('#b7b1a4',['#a39d90','#cbc5b8'],2,80);plane(2.4,108,t,s,.04,-66);plane(2.4,108,t,s,.04,66);plane(2.4,108,t,-66,.045,s).rotation.z=Math.PI/2;plane(2.4,108,t,66,.045,s).rotation.z=Math.PI/2}
for(let v=-116;v<=116;v+=5)if(Math.abs(v)>7){B(.18,.01,2.4,0xf2cf4a,0,.05,v);B(2.4,.01,.18,0xf2cf4a,v,.05,0)}
/* colliders */
const walls=[];const solid=(x,z,w,d)=>walls.push({x,z,w:w/2,d:d/2});
const hit=(x,z,r)=>walls.find(a=>Math.abs(x-a.x)<a.w+r&&Math.abs(z-a.z)<a.d+r)||Math.abs(x)>118||Math.abs(z)>118;
function label(t,bg,x,y,z,ry){const m=new THREE.MeshBasicMaterial({map:tex(512,96,g=>{g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle='#fff';g.font='bold 50px sans-serif';g.textAlign='center';g.fillText(t,256,66)})});add(new THREE.PlaneGeometry(6,1.1),m,x,y,z).rotation.y=ry}
/* enterable buildings: door faces the main road */
const places=[];
function building(x,z,name,color,sign){const s=x<0?1:-1,w=10,d=10,h=4.6,wm=M(color,.9);
const wall=(cx,cz,ww,dd)=>{B(ww,h,dd,wm,cx,h/2,cz);solid(cx,cz,ww,dd)};
wall(x-s*w/2,z,.4,d);wall(x,z-d/2,w,.4);wall(x,z+d/2,w,.4);
for(const k of[-1,1]){wall(x+s*w/2,z+k*3.25,.4,3.5);B(.12,1.6,2,M(0x2b4a6b,.1,.7),x+s*(w/2+.22),2,z+k*3.25);B(.2,.12,2.2,0xf4f1ea,x+s*(w/2+.25),1.15,z+k*3.25)}
B(.4,1.4,3,wm,x+s*w/2,h-.7,z);
const roof=B(w+.8,.4,d+.8,0x7b4434,x,h+.2,z);
plane(w,d,noise('#c2a67f',['#b0946e','#d2b890'],4,4),x,.06,z);
for(const y of[.8,1.7]){B(.8,.1,7,0x6e533a,x-s*4.3,y,z);for(let i=0;i<14;i++)B(.35,.45,.3,[0xd62f3f,0x2e7dd1,0xf4c430,0x2e8b57][i%4],x-s*4.3,y+.28,z-3.2+i*.49)}
B(1,1,3,0x7a4a2a,x-s*2,.5,z);solid(x-s*2,z,1,3);
label(name,sign,x+s*(w/2+.25),h-.6,z,s*Math.PI/2);
places.push({name,x,z,roof,w:w/2,d:d/2})}
building(-15,-18,'KASALXONA','#eef1f2','#1d8a5a');building(15,-18,'MILITSIYA','#cdd8e6','#1f4fa0');building(-15,18,'CHOYXONA','#e8cfa0','#8a3b2b');
building(15,18,'MAKTAB','#cf8262','#5b3a7e');building(-15,-36,'BOZOR','#ead9b8','#b0641c');building(15,-36,'AVTOSALON','#bfc9d0','#333f55');building(-15,36,'QUROL DOʻKONI','#a9a48c','#4a5230');building(15,36,'TAKSI PARK','#f0dc8a','#8a6a00');
/* houses, trees, cotton, mountains, vending */
function house(x,z){const s=x<0?1:-1,c=[0xf0e3c8,0xe6cfa4,0xf3ead8,0xd9b38c][Math.random()*4|0];B(8,3,7,c,x,1.5,z);solid(x,z,8,7);const r=Cy(0,6,2.2,Math.random()<.5?0x9a4a34:0x6d7d8b,x,4.1,z);r.rotation.y=Math.PI/4;B(.1,2,1.3,0x2c6e8f,x+s*4.05,1,z+1.8);for(const k of[-2,0])B(.1,1,1.1,M(0x35557a,.15,.6),x+s*4.05,1.8,z+k)}
for(let v=56;v<=104;v+=14)for(const z of[v,-v])for(const x of[-15,15])house(x,z);
for(let v=30;v<=100;v+=14)for(const x of[v,-v])for(const z of[-15,15])house(x,z);
const leafG=new THREE.IcosahedronGeometry(1,1);
function tree(x,z){Cy(.16,.28,2.6,0x6e533a,x,1.3,z);solid(x,z,.5,.5);for(let i=0;i<8;i++){const l=add(leafG,M([0x2f6b2f,0x3f8238,0x558f3a][i%3],1),x+rnd(-.9,.9),rnd(2.8,4.4),z+rnd(-.9,.9));l.scale.setScalar(rnd(.7,1))}}
for(let v=11;v<=112;v+=11)for(const q of[v,-v]){tree(-8,q);tree(8,q);if(v>22){tree(q,-8);tree(q,8)}}
for(let i=0;i<700;i++){const x=(i%2?1:-1)*rnd(26,110),z=(i%4<2?1:-1)*rnd(26,110);Sp(.3,0x55803a,x,.25,z).castShadow=false;Sp(.14,0xffffff,x,.55,z).castShadow=false}
for(let i=0;i<22;i++){const a=i/22*6.283,h=rnd(20,42);add(new THREE.ConeGeometry(rnd(28,45),h,7),M(0x7f8fae,1),Math.cos(a)*230,h/2-2,Math.sin(a)*230).castShadow=false}
const vends=[[-7,27],[7,-27]];for(const[x,z]of vends){B(.9,2,.8,0xc0121f,x,1,z);B(.6,.9,.05,0x9fe0ff,x,1.3,z+.42);solid(x,z,.9,.8)}
/* people */
function person(o){const p=new THREE.Group();S.add(p);const skin=[0xd39b72,0xc68a62,0xe0ac82][Math.random()*3|0];p.L=[];p.A=[];
function limb(x,y,c,len,r,foot){const g=new THREE.Group();g.position.set(x,y,0);p.add(g);Cy(r,r*.82,len/2,c,0,-len/4,0,g);const k=new THREE.Group();k.position.y=-len/2;g.add(k);Sp(r*.85,c,0,0,0,k);Cy(r*.82,r*.6,len/2,foot?c:skin,0,-len/4,0,k);foot?B(.19,.12,.34,0x222222,0,-len/2,.07,k):Sp(.075,skin,0,-len/2-.03,0,k);g.k=k;return g}
for(const d of[-.14,.14])p.L.push(limb(d,.96,o.pants,.9,.12,true));for(const d of[-.35,.35])p.A.push(limb(d,1.56,o.top,.7,.09));
Cy(.3,.23,.72,o.top,0,1.3,0,p).scale.z=.65;Sp(.3,o.top,0,1.62,0,p).scale.set(1.05,.5,.65);Cy(.23,.24,.1,0x1c1c1c,0,.96,0,p).scale.z=.66;
Cy(.08,.09,.14,skin,0,1.76,0,p);Sp(.2,skin,0,1.98,0,p).scale.set(.92,1.12,.95);
for(const d of[-.07,.07]){Sp(.032,0xffffff,d,2.01,.17,p);Sp(.018,0x26180f,d,2.01,.197,p);B(.08,.02,.02,0x2a1c12,d,2.07,.19,p)}
B(.04,.08,.05,skin,0,1.95,.2,p);B(.09,.022,.02,0x9a4a3c,0,1.87,.185,p);
const hair=add(geo('hair',()=>new THREE.SphereGeometry(.218,14,10,0,6.283,0,1.32)),M(o.woman?0x2e7d8c:0x1c140f),0,2.02,-.02,p);hair.rotation.x=-.25;
if(o.woman){Cy(.25,.42,.75,o.top,0,.85,0,p);Cy(.34,.37,.09,0xffd166,0,.72,0,p)}
if(o.cap){Cy(.22,.2,.12,o.cap,0,2.21,0,p);B(.3,.03,.18,0x111111,0,2.16,.2,p)}
if(o.doc){B(.16,.05,.02,0xd62f3f,.13,1.5,.21,p);B(.05,.16,.02,0xd62f3f,.13,1.5,.21,p)}
return p}
function anim(p,ph,amp){const s=Math.sin(ph)*amp;p.L.forEach((l,i)=>{const v=i?-s:s;l.rotation.x=v;l.k.rotation.x=Math.max(0,-v)*1.2+amp*.15});p.A.forEach((a,i)=>{a.rotation.x=(i?s:-s)*.8;a.k.rotation.x=-amp*.5})}
const KINDS=[{top:0xf4f7f8,pants:0x32495e,doc:1,job:'Shifokor'},{top:0x2b4c7e,pants:0x1c2a44,cap:0x223a63,job:'Militsioner'},{top:0x9a3d5f,pants:0x6b2a45,woman:1,job:'Aholi'},{top:0x6b7f52,pants:0x3a3a3a,job:'Fermer'},{top:0xe8e8e8,pants:0x222222,cap:0x222222,job:'Aholi'},{top:0xb5306b,pants:0x6b2a45,woman:1,job:'Oʻqituvchi'}];
const npcs=[];for(let i=0;i<30;i++){const o=KINDS[i%6],p=person(o),ax=i%2;const n={p,o,ax,side:(i%4<2?-6.2:6.2),dir:Math.random()<.5?1:-1,t:rnd(-100,100),sp:rnd(1,1.8),hp:3,down:0};npcs.push(n)}
/* cars */
const TYPES={Cobalt:{c:0xf4f5f7,max:26,price:3000},Gentra:{c:0x15161a,max:29,price:5000},Spark:{c:0xc0121f,max:22,price:1500},Damas:{c:0x2e7dd1,max:18,price:1000,van:1}};
const cars=[];
function car(type,x,z,rot){const t=TYPES[type],g=new THREE.Group();S.add(g);g.position.set(x,0,z);g.rotation.y=rot;const paint=new THREE.MeshStandardMaterial({color:new THREE.Color(t.c).convertSRGBToLinear(),roughness:.22,metalness:.55}),glass=M(0x14202e,.05,.85),parts=[];
function prof(pts,w,m){const s=new THREE.Shape();s.moveTo(...pts[0]);pts.slice(1).forEach(p=>s.lineTo(...p));const e=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:3});e.translate(0,0,-w/2);const o=add(e,m,0,0,0,g);o.rotation.y=-Math.PI/2;parts.push(o)}
const short=type=='Spark'?.82:1;
if(t.van){prof([[-1.8,.5],[1.8,.5],[1.85,1.2],[1.6,1.95],[-1.8,1.95]],1.55,paint);for(const s of[-.89,.89])B(.02,.55,2.6,glass,s,1.55,-.15,g);B(1.4,.55,.06,glass,0,1.55,1.82,g)}
else{prof([[-2,.5],[2,.5],[2.1,.85],[1.15,1.05],[-1.5,1.1],[-2.1,1]],1.6,paint);prof([[-1.3,1.2],[-.8,1.68],[.45,1.68],[1.05,1.2]],1.4,glass);B(1.45,.07,1.2,paint,0,1.78,-.15,g);for(const s of[-.81,.81])B(.04,.5,.08,paint,s,1.45,-.15,g)}
for(const s of[-.9,.9])for(const q of[-1.3,1.3]){const w=Cy(.42,.42,.3,0x111111,s,.42,q,g);w.rotation.z=Math.PI/2;const h=Cy(.25,.25,.32,M(0xcfd3d8,.2,.9),s,.42,q,g);h.rotation.z=Math.PI/2;for(let k=0;k<3;k++)B(.34,.42,.06,0x666a70,s,.42,q,g).rotation.x=k*1.047}
for(const s of[-.55,.55]){B(.36,.14,.06,0xfff6c8,s,.85,t.van?1.9:2.18,g);B(.36,.14,.06,0xff2a2a,s,.85,t.van?-1.9:-2.18,g)}
B(.6,.16,.05,0xeeeeee,0,.65,t.van?1.92:2.22,g);g.scale.z=short;
const c={g,type,t,v:0,dmg:0,parts,owned:false,short};cars.push(c);return c}
car('Cobalt',3,8,Math.PI);car('Damas',-3,-10,0);car('Spark',3,30,Math.PI);car('Gentra',-3,42,0);car('Cobalt',26,2.5,Math.PI/2);car('Damas',-30,-2.5,-Math.PI/2);
/* crash deformation */
function dent(c,front){c.parts.forEach(o=>{if(!o.own){o.geometry=o.geometry.clone();o.own=1}const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i);if(front?x>1.2:x<-1.2){a.setX(i,x*(1-rnd(0,.08)));a.setY(i,a.getY(i)+rnd(-.06,.04))}}a.needsUpdate=true;o.geometry.computeVertexNormals()})}
/* particles and tracks */
const fx=[];function burst(x,y,z,color,n,size){for(let i=0;i<n;i++){const o=B(size,size,size,color,x,y,z);o.castShadow=false;fx.push({o,vx:rnd(-3,3),vy:rnd(1,5),vz:rnd(-3,3),life:rnd(.4,1)})}}
const marks=[],markM=new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.4,depthWrite:false});
function mark(x,z,w,l,r){const o=new THREE.Mesh(geo('m'+w+l,()=>new THREE.PlaneGeometry(w,l).rotateX(-Math.PI/2)),markM);o.position.set(x,.07,z);o.rotation.y=r;S.add(o);marks.push(o);if(marks.length>300)S.remove(marks.shift())}
/* player and state */
const hero=person({top:0x222831,pants:0x394b63});hero.position.set(6,0,6);
const gun=new THREE.Group();hero.A[1].k.add(gun);gun.position.y=-.38;gun.visible=false;B(.09,.36,.14,0x1b1b1d,0,-.14,.03,gun);const rifleExt=B(.07,.34,.08,0x333333,0,-.42,.03,gun);
let P={money:500,hp:100,job:null,weapons:{},w:null,wanted:0},car0=null,vy=0,phase=0,stepT=0,camA=Math.PI,camH=.32,cool=0,msg='',msgT=0,target=null,wantT=0;
try{const s=JSON.parse(localStorage.getItem('yz'));if(s){P.money=s.money;P.weapons=s.weapons||{}}}catch(e){}
const save=()=>{try{localStorage.setItem('yz',JSON.stringify({money:P.money,weapons:P.weapons}))}catch(e){}};
const say=t=>{msg=t;msgT=4};
const marker=Cy(1.2,1.2,8,new THREE.MeshBasicMaterial({color:0xffd21f,transparent:true,opacity:.35}),0,4,0);marker.castShadow=false;marker.visible=false;
const SPOTS=[[-8,-18],[8,-18],[-8,18],[8,18],[-8,-36],[8,36],[40,3],[-60,-3],[3,70],[-3,-80]];
function newTarget(){const s=SPOTS[Math.random()*SPOTS.length|0];target={x:s[0],z:s[1]};marker.position.set(s[0],4,s[1]);marker.visible=true}
function setJob(j){P.job=j;newTarget();say(j+': sariq ustunga boring')}
const pos=()=>car0?car0.g.position:hero.position;
/* menus */
function menu(title,items){const m=$('menu');m.innerHTML='';m.style.display='block';const h=document.createElement('b');h.textContent=title;m.append(h);[...items,['Yopish',()=>{}]].forEach(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{m.style.display='none';f()};m.append(b)})}
const buy=(price,f)=>{if(P.money<price){say('Pul yetmaydi');return}P.money-=price;f();save()};
const eat=(n,price,hp)=>[n+' - '+price,()=>buy(price,()=>{P.hp=Math.min(100,P.hp+hp);say(n+' olindi')})];
const jobs=()=>menu('Ish tanlang',['Taksist','Shifokor','Militsioner','Kuryer','Fermer'].map(j=>[j,()=>setJob(j)]));
const SHOP={'CHOYXONA':()=>menu('Choyxona',[eat('Osh',60,50),eat('Choy',10,10)]),'BOZOR':()=>menu('Bozor',[eat('Non',15,15),eat('Qovun',30,30),['Paxta topshirish ishi',()=>setJob('Fermer')]]),
'KASALXONA':()=>menu('Kasalxona',[['Davolanish - 100',()=>buy(100,()=>{P.hp=100;say('Sogʻaydingiz')})],['Shifokor boʻlib ishlash',()=>setJob('Shifokor')]]),
'MILITSIYA':()=>menu('Militsiya',[['Militsioner boʻlib ishlash',()=>setJob('Militsioner')],['Jarima toʻlash - 300',()=>buy(300,()=>P.wanted=0)]]),
'MAKTAB':jobs,'TAKSI PARK':()=>menu('Taksi park',[['Taksist boʻlish',()=>setJob('Taksist')],['Kuryer boʻlish',()=>setJob('Kuryer')]]),
'QUROL DOʻKONI':()=>menu('Qurol',[['Toʻpponcha - 300',()=>buy(300,()=>{P.weapons.pistol=1;P.w='pistol'})],['Avtomat - 1200',()=>buy(1200,()=>{P.weapons.rifle=1;P.w='rifle'})]]),
'AVTOSALON':()=>menu('Avtosalon',Object.keys(TYPES).map(k=>[k+' - '+TYPES[k].price,()=>buy(TYPES[k].price,()=>{car(k,7.5,-36,0).owned=true;say(k+' eshik oldida')})]))};
const inside=()=>places.find(a=>Math.abs(hero.position.x-a.x)<a.w&&Math.abs(hero.position.z-a.z)<a.d);
function use(){
if(car0){const g=car0.g,a=g.rotation.y;let x=g.position.x+Math.cos(a)*2,z=g.position.z-Math.sin(a)*2;if(hit(x,z,.4)){x=g.position.x-Math.cos(a)*2;z=g.position.z+Math.sin(a)*2}hero.position.set(x,0,z);hero.visible=true;car0.v=0;car0=null;return}
const h=hero.position,c=cars.find(c=>c.g.position.distanceTo(h)<3.5);if(c){car0=c;hero.visible=false;camA=c.g.rotation.y+Math.PI;say(c.type+(c.owned?'':' (birovniki)'));if(!c.owned)P.wanted=Math.max(P.wanted,1),wantT=25;return}
const b=inside();if(b){SHOP[b.name]();return}
if(vends.some(([x,z])=>Math.hypot(h.x-x,h.z-z)<2.5)){menu('Avtomat apparati',[eat('Ichimlik',20,15),eat('Shokolad',25,20)]);return}
say('Mashina, apparat yoki bino ichiga yaqinlashing')}
function jump(){if(!car0&&hero.position.y<=0)vy=6}
const flash=Sp(.14,new THREE.MeshBasicMaterial({color:0xffcc44}),0,-9,0);
function fire(){if(car0||cool>0)return;if(!P.w){say('Qurol yoʻq: qurol doʻkoniga boring');return}
cool=P.w=='rifle'?.12:.45;const a=hero.rotation.y,dx=Math.sin(a),dz=Math.cos(a),h=hero.position;flash.position.set(h.x+dx*.9-dz*.35,h.y+1.5,h.z+dz*.9+dx*.35);setTimeout(()=>flash.position.y=-9,50);
let best=null,bd=30;for(const n of npcs){if(n.down)continue;const rx=n.p.position.x-h.x,rz=n.p.position.z-h.z,d=rx*dx+rz*dz;if(d>0&&d<bd&&Math.abs(rx*dz-rz*dx)<.9){bd=d;best=n}}
for(let d=1;d<bd;d+=.5)if(hit(h.x+dx*d,h.z+dz*d,.05)){best=null;break}
P.wanted=Math.max(P.wanted,2);wantT=30;
if(best){burst(best.p.position.x,1.4,best.p.position.z,0x9b1010,8,.07);if(--best.hp<=0)knock(best)}}
function knock(n){n.down=8;n.p.rotation.x=-Math.PI/2;n.p.position.y=.3;P.wanted=Math.min(5,P.wanted+1);wantT=30}
function swap(){const l=[null,...Object.keys(P.weapons)];P.w=l[(l.indexOf(P.w)+1)%l.length]}
/* input */
let jx=0,jy=0,run=false,joyId=null,lookId=null,lx=0,ly=0,firing=false,lookT=0;const keys={};
const joy=$('joy'),knob=$('knob');
function moveJoy(e){const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-60)/50,y=(e.clientY-r.top-60)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}jx=x;jy=y;knob.style.left=35+x*40+'px';knob.style.top=35+y*40+'px'}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);moveJoy(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)moveJoy(e)};
joy.onpointerup=joy.onpointercancel=()=>{joyId=null;jx=jy=0;knob.style.left=knob.style.top='35px'};
const cv=R.domElement;cv.onpointerdown=e=>{lookId=e.pointerId;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(lookId)};
cv.onpointermove=e=>{if(e.pointerId!==lookId)return;camA-=(e.clientX-lx)*.006;camH=Math.max(.05,Math.min(1,camH+(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY;lookT=2};
cv.onpointerup=cv.onpointercancel=()=>lookId=null;
$('bE').onclick=use;$('bJ').onpointerdown=jump;$('bW').onclick=swap;
$('bF').onpointerdown=()=>firing=true;$('bF').onpointerup=$('bF').onpointerleave=$('bF').onpointercancel=()=>firing=false;
$('bR').onclick=()=>{run=!run;$('bR').style.background=run?'#2a7':''};
$('bM').onclick=()=>menu('Menyu',[['Ish tanlash',jobs],['Yordam olish: 200 soʻm',()=>{P.money+=200;save()}],['Mashinani taʼmirlash - 200',()=>{if(car0)buy(200,()=>{car0.dmg=0;say('Motor tuzatildi')})}]]);
onkeydown=e=>{keys[e.code]=1;if(e.code=='KeyE')use();if(e.code=='Space')jump();if(e.code=='KeyQ')swap()};onkeyup=e=>keys[e.code]=0;
/* update */
function update(dt){
const ix=jx+(keys.KeyD?1:0)-(keys.KeyA?1:0),iy=jy+(keys.KeyS?1:0)-(keys.KeyW?1:0);
cool-=dt;lookT-=dt;if(firing||keys.KeyF)fire();
if(car0){const c=car0,g=c.g,max=c.t.max*(c.dmg>=100?.15:1-c.dmg/200);
c.v+=-iy*14*dt;c.v*=1-dt*(Math.abs(iy)<.1?1.2:.25);c.v=Math.max(-8,Math.min(max,c.v));
const turn=-ix*dt*1.9*Math.max(-1,Math.min(1,c.v/8));g.rotation.y+=turn;
const a=g.rotation.y,fx_=Math.sin(a),fz=Math.cos(a),nx=g.position.x+fx_*c.v*dt,nz=g.position.z+fz*c.v*dt;
const blocked=[1.6,0,-1.6].some(k=>hit(nx+fx_*k*c.short,nz+fz*k*c.short,.9))||cars.some(o=>o!==c&&Math.hypot(o.g.position.x-nx,o.g.position.z-nz)<2.6&&Math.hypot(o.g.position.x-nx,o.g.position.z-nz)<o.g.position.distanceTo(g.position));
if(blocked){const s=Math.abs(c.v);if(s>5){c.dmg=Math.min(100,c.dmg+s*1.6);dent(c,c.v>0);burst(g.position.x+fx_*2*Math.sign(c.v),1,g.position.z+fz*2*Math.sign(c.v),0x999999,12,.14);P.hp-=Math.max(0,s-12)}c.v*=-.3}else g.position.set(nx,0,nz);
if(Math.abs(c.v)>5&&(Math.abs(ix)>.5||iy>.5))for(const s of[-.9,.9])mark(g.position.x+fz*s-fx_*1.3,g.position.z-fx_*s-fz*1.3,.28,.7,a);
for(const n of npcs)if(!n.down&&Math.abs(c.v)>4&&n.p.position.distanceTo(g.position)<2){burst(n.p.position.x,1,n.p.position.z,0x9b1010,10,.08);knock(n);c.v*=.7}
if(c.dmg>55&&Math.random()<.25)burst(g.position.x+fx_*1.6,1.2,g.position.z+fz*1.6,0x555555,1,.25);
if(lookT<=0){let d=a+Math.PI-camA;d=Math.atan2(Math.sin(d),Math.cos(d));camA+=d*dt*3}
}else{const l=Math.min(1,Math.hypot(ix,iy)),sp=(run||keys.ShiftLeft?8:3.6)*l,h=hero.position;
if(l>.1){const a=Math.atan2(ix,iy)+camA;hero.rotation.y=a;const nx=h.x+Math.sin(a)*sp*dt,nz=h.z+Math.cos(a)*sp*dt;if(!hit(nx,h.z,.35))h.x=nx;if(!hit(h.x,nz,.35))h.z=nz;phase+=sp*dt*2.6;
stepT-=sp*dt;if(stepT<0&&h.y<=0){stepT=.8;const k=Math.sin(phase)>0?.14:-.14;mark(h.x+Math.cos(a)*k,h.z-Math.sin(a)*k,.14,.3,a)}}
else if(P.w)hero.rotation.y=firing?camA+Math.PI:hero.rotation.y;
vy-=16*dt;h.y=Math.max(0,h.y+vy*dt);if(h.y==0)vy=Math.max(0,vy);
anim(hero,phase,l>.1?(sp>5?1:.6):0);
if(h.y>0)hero.L.forEach((q,i)=>{q.rotation.x=i?.5:-.7;q.k.rotation.x=.9});
gun.visible=!!P.w;rifleExt.visible=P.w=='rifle';if(P.w&&(firing||cool>0)){hero.A[1].rotation.x=-1.5;hero.A[1].k.rotation.x=0}}
for(const n of npcs){if(n.down){n.down-=dt;if(n.down<=0){n.down=0;n.hp=3;n.p.rotation.x=0;n.p.position.y=0;n.t=rnd(-100,100)}continue}
const scared=n.p.position.distanceTo(pos())<14&&(firing||cool>0),sp=scared?5:n.sp;n.t+=n.dir*sp*dt;if(Math.abs(n.t)>105)n.dir*=-1;
n.p.position.set(n.ax?n.t:n.side,0,n.ax?n.side:n.t);n.p.rotation.y=n.ax?n.dir*Math.PI/2:(n.dir>0?0:Math.PI);
if(n.p.position.distanceTo(C.position)<60)anim(n.p,n.t*2.6,scared?1:.55)}
if(P.wanted){wantT-=dt;const p=pos();if(npcs.some(n=>!n.down&&n.o.job=='Militsioner'&&n.p.position.distanceTo(p)<3)&&P.job!='Militsioner'){const fine=Math.min(P.money,100*P.wanted);P.money-=fine;P.wanted=0;say('Ushlandingiz. Jarima: '+fine);save()}if(wantT<=0){P.wanted--;wantT=20}}
if(target&&Math.hypot(pos().x-target.x,pos().z-target.z)<3.5){const need=P.job=='Taksist'&&!car0;if(need){if(msgT<=0)say('Taksi uchun mashina kerak')}else{const pay={Taksist:200,Shifokor:250,Militsioner:300,Kuryer:150,Fermer:120}[P.job];P.money+=pay;save();say('Vazifa bajarildi: +'+pay+' soʻm');newTarget()}}
if(P.hp<=0){P.hp=100;P.money=Math.max(0,P.money-200);P.wanted=0;if(car0)use();hero.position.set(-8,0,-18);say('Kasalxonada davolandingiz')}
for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;f.vy-=12*dt;f.o.position.x+=f.vx*dt;f.o.position.y=Math.max(.05,f.o.position.y+f.vy*dt);f.o.position.z+=f.vz*dt;if(f.life<=0){S.remove(f.o);fx.splice(i,1)}}
for(const c of clouds){c.position.x+=dt;if(c.position.x>200)c.position.x=-200}
const b=car0?null:inside();places.forEach(a=>a.roof.visible=a!==b);
const p=pos(),dist=car0?10:b?4:6.5,ch=b?.45:camH;C.position.set(p.x+Math.sin(camA)*dist*Math.cos(ch),p.y+1.8+Math.sin(ch)*dist,p.z+Math.cos(camA)*dist*Math.cos(ch));C.lookAt(p.x,p.y+1.6,p.z);
sun.position.set(p.x+25,40,p.z+18);sun.target.position.copy(p);msgT-=dt}
/* hud and minimap */
const mc=$('map').getContext('2d');let hudT=0;
function hud(){$('hud').textContent=P.money+' soʻm | ❤ '+Math.ceil(P.hp)+' | '+'★'.repeat(P.wanted)+' '+(P.w=='rifle'?'Avtomat':P.w?'Toʻpponcha':'')+(car0?' | '+Math.round(Math.abs(car0.v)*3.6)+' km/soat | shikast '+Math.round(car0.dmg)+'%':'');
const b=car0?null:inside();$('mis').textContent=msgT>0?msg:b?b.name+': "Kirish" tugmasini bosing':P.job?P.job+' ishi: sariq ustunga boring':'Yozyovon · Menyudan ish tanlang';
const p=pos(),k=.9,q=(x,z,c,r)=>{mc.fillStyle=c;mc.fillRect(55+(x-p.x)*k-r/2,55+(z-p.z)*k-r/2,r,r)};mc.clearRect(0,0,110,110);
mc.fillStyle='#888';mc.fillRect(55+(-5-p.x)*k,0,10*k,110);mc.fillRect(0,55+(-5-p.z)*k,110,10*k);
places.forEach(a=>q(a.x,a.z,'#e9a',8));cars.forEach(c=>q(c.g.position.x,c.g.position.z,'#6cf',4));if(target)q(target.x,target.z,'#fd2',7);q(p.x,p.z,'#4f8',7)}
let last=performance.now();
function loop(n){const dt=Math.min(.05,(n-last)/1000);last=n;if($('menu').style.display!='block')update(dt);if((hudT-=dt)<0){hudT=.1;hud()}R.render(S,C);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
