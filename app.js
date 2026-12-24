/* ===== CONFIG ===== */
const CFG={LIFF_ID:'2013203664-T6YI74D4',API:'https://script.google.com/macros/s/AKfycbyp4V70WDv3L7Z6tB3rc79TVqOzd7iP7cL1sfgXhnKeNYcIelhTsXGFY6FvNg53z_mg/exec'};
const BASE=location.origin+location.pathname; // redirect กลับหน้าสะอาดเสมอ (ไม่พก query เก่า)
const Ses={get:()=>{try{return localStorage.ld_ses||null}catch(_){return null}},set:t=>{S.ses=t;try{localStorage.ld_ses=t}catch(_){}},clear:()=>{S.ses=null;try{localStorage.removeItem('ld_ses')}catch(_){}}};
const readCart=()=>{try{const c=JSON.parse(localStorage.ld_cart||'[]');return Array.isArray(c)?c.filter(i=>i&&i.pid&&i.opt&&Array.isArray(i.opt.toppings)):[]}catch(_){return[]}};
const S={tab:'shop',cats:[],prods:[],cat:'all',q:'',shop:{},cart:readCart(),me:null,tok:null,ses:Ses.get(),orders:[],pos:null};
const $=s=>document.querySelector(s),baht=n=>'฿'+Number(n).toLocaleString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2600)};
const save=bump=>{try{localStorage.ld_cart=JSON.stringify(S.cart)}catch(_){}const n=S.cart.reduce((a,i)=>a+i.qty,0),b=$('#badge');b.hidden=!n;b.textContent=n;if(bump){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}};
const ORD={NEW:['รอร้านรับออเดอร์','wait'],CONFIRMED:['ร้านรับออเดอร์แล้ว',''],ACCEPTED:['ร้านรับออเดอร์แล้ว',''],PREPARING:['กำลังทำเครื่องดื่ม',''],DELIVERING:['กำลังจัดส่ง',''],DONE:['สำเร็จ',''],COMPLETED:['สำเร็จ',''],CANCELLED:['ยกเลิก','bad']};
const PAY={UNPAID:'ชำระปลายทาง',PENDING:'รอโอนเงิน',VERIFYING:'แจ้งโอนแล้ว รอตรวจสอบ',PAID:'ชำระแล้ว'},PM={COD:'เงินสดปลายทาง',PROMPTPAY:'PromptPay'};
const ICON={shop:'<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',cart:'<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>',orders:'<path d="M7 3h10a1 1 0 011 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 011-1zM9 8h6M9 12h6"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'};
document.querySelectorAll('#nav button').forEach(b=>{b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[b.dataset.t]}</svg>`)});
/* ===== AUTH / SESSION =====
   LINE ID Token หมดอายุใน 1 ชม. และ LIFF access token ใน 12 ชม. จึงเก็บแค่นั้นไม่พอ
   เซิร์ฟเวอร์จะออก "เซสชันของร้านเอง" (อายุหลายสัปดาห์) ตอน login สำเร็จ → เก็บใน localStorage แล้วแนบทุกคำขอ */
const AUTHERR=/LINE Token|ไม่พบการเข้าสู่ระบบ|SESSION_EXPIRED/;
let liffOn=false,rl=null;
async function post(action,data){ // text/plain หลีกเลี่ยง CORS preflight ของ GAS
  const body=JSON.stringify({action,session:S.ses||undefined,idToken:S.ses?undefined:S.tok,data});
  const safe=['login','categories','products','orders'].includes(action); // ลองซ้ำเฉพาะคำขอที่ซ้ำได้
  let j;for(let n=0;;n++){const c=new AbortController(),t=setTimeout(()=>c.abort(),45000);
    try{const r=await fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain'},body,signal:c.signal});j=await r.json();break}
    catch(_){if(!safe||n)throw new Error('เชื่อมต่อร้านไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่');await new Promise(f=>setTimeout(f,1200))}
    finally{clearTimeout(t)}}
  if(j.session)Ses.set(j.session); // เซิร์ฟเวอร์ออก/ต่ออายุเซสชันให้
  return j}
async function api0(action,data={}){
  let j=await post(action,data);
  if(!j.success&&AUTHERR.test(j.error||'')){await relogin();j=await post(action,data)} // ลองขอเซสชันใหม่แบบเงียบก่อน
  if(!j.success){if(AUTHERR.test(j.error||''))await goLogin();throw new Error(j.error||'เกิดข้อผิดพลาด')}
  return j.data}
async function liffInit(){if(liffOn)return;await liff.init({liffId:CFG.LIFF_ID,withLoginOnExternalBrowser:true});liffOn=true;cleanUrl()}
function cleanUrl(){try{const u=new URL(location.href);let c=0;['code','state','liffClientId','liffRedirectUri','liff.state','liff.referrer','error','error_description'].forEach(k=>{if(u.searchParams.has(k)){u.searchParams.delete(k);c=1}});if(c)history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(_){}} // URL สะอาด → กดที่คั่นหน้าตอนไหนก็ได้
function relogin(){return rl=rl||(async()=>{Ses.clear();await liffInit();
  if(!liff.isLoggedIn())return goLogin();
  S.tok=liff.getIDToken();const j=await post('login',{});if(!j.success)return goLogin()})().finally(()=>{rl=null})}
async function goLogin(manual){Ses.clear();
  if(!manual){let t=0;try{t=+sessionStorage.ld_rl||0;sessionStorage.ld_rl=Date.now()}catch(_){}
    if(Date.now()-t<2e4)throw new Error('เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')} // กัน redirect วนลูป
  try{await liffInit();liff.logout()}catch(_){}
  liff.login({redirectUri:BASE});throw new Error('เซสชันหมดอายุ กำลังเข้าสู่ระบบใหม่…')}
function logout(){Ses.clear();try{if(liffOn)liff.logout();Object.keys(localStorage).filter(k=>k.startsWith('LIFF_STORE:')).forEach(k=>localStorage.removeItem(k))}catch(_){}location.reload()}
const openExt=()=>liff.openWindow({url:location.origin+location.pathname,external:true});
function forceExternal(){
  $('#view').innerHTML=`<div class=page-h><h1>LOCAL DRINK</h1><p class=mut>กรุณาเปิดร้านในเบราว์เซอร์เพื่อสั่งซื้อ</p><button class=btn onclick="openExt()">เปิดในเบราว์เซอร์</button></div>`;
  try{openExt()}catch(_){}}
const skel=()=>`<div class="sk hero-sk"></div><div class=grid style="margin-top:24px">${'<div class="sk card"></div>'.repeat(4)}</div>`;
async function bootstrap(){
  const [m,c,p]=await Promise.all([api('login',{}),api('categories'),api('products')]);
  S.me=m.customer;S.shop=m.shop;S.cats=c;S.prods=p;reprice();save();go('shop');loadOrders(true);startPoll();if(complete(S.me))setTimeout(offerInstall,1500);else onboard();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(_){}} // ขอให้ iOS/Chrome เก็บข้อมูลเว็บถาวร
async function init(){
  if(needGate()){renderGate();setTimeout(()=>{if(needGate()&&!dip){gateWaited=true;renderGate()}},3000);return}
  document.body.classList.remove('gate');$('#view').innerHTML=skel();
  try{
    // มีเซสชันของร้านเก็บอยู่ในเครื่อง → เข้าได้เลย ไม่ต้องผ่าน LINE Login (ไม่โดนเด้งออกตอนปิด/เปิดใหม่)
    if(S.ses&&!inLine&&!/[?&](code|liffClientId)=/.test(location.search)){await bootstrap();return}
    await liffInit();
    if(liff.isInClient()){forceExternal();return}
    if(!liff.isLoggedIn()){liff.login({redirectUri:BASE});return}
    S.tok=liff.getIDToken();await bootstrap()
  }catch(e){$('#view').innerHTML=`<div class=page-h><h1>เข้าสู่ระบบไม่สำเร็จ</h1><p class=mut>${esc(e.message)}</p><button class=btn onclick="location.reload()">ลองใหม่</button><button class="btn ghost" onclick="goLogin(1)">เข้าสู่ระบบด้วย LINE</button></div>`}}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
function go(t){S.tab=t;document.body.dataset.tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const v=$('#view');v.classList.remove('in');void v.offsetWidth;v.classList.add('in');scrollTo(0,0);
  ({shop:()=>shop(),cart:()=>cart(),orders:()=>{orders();loadOrders()},me:()=>me()})[t]()}
/* ----- shop ----- */
// ปรับราคา/ตัดเมนูที่หมดออกจากตะกร้าที่ค้างไว้
function reprice(){const n=S.cart.length;S.cart=S.cart.filter(it=>{const p=S.prods.find(x=>x.ProductID===it.pid);if(!p||!p.IsAvailable)return false;
  const c=p.Options||DEF,sz=c.sizes.find(s=>s.n===it.opt.size)||c.sizes[0],tp=(c.toppings||[]).filter(t=>it.opt.toppings.includes(t.n));
  it.opt.size=sz.n;it.opt.toppings=tp.map(t=>t.n);it.name=p.Name;it.unit=+p.Price+(+sz.add||0)+tp.reduce((a,t)=>a+(+t.add||0),0);return true});
  if(S.cart.length<n)toast('นำเมนูที่หมดออกจากตะกร้าแล้ว')}
const DEF={sizes:[{n:'M',add:0},{n:'L',add:10}],toppings:[{n:'ไข่มุก',add:10}]};
function pickCat(i){S.cat=[{CategoryID:'all'},...S.cats][i].CategoryID;document.querySelectorAll('.chip').forEach((c,k)=>c.classList.toggle('on',k===i));grid(true)}
function shop(){const open=S.shop.IsOpen!=='FALSE';
  $('#view').innerHTML=`<header class=hero><span class="status ${open?'':'off'}"><i></i>${open?'เปิดรับออเดอร์':'ร้านปิดอยู่'}</span><h1>${esc(S.shop.ShopName||'LOCAL DRINK')}</h1><p>${esc(S.shop.Welcome)}</p></header>
  <div class=search><input id=sq type=search placeholder="ค้นหาเมนู" aria-label="ค้นหาเมนู" value="${esc(S.q)}" oninput="S.q=this.value;grid()"></div>
  <div class=chips>${[{CategoryID:'all',CategoryName:'ทั้งหมด'},...S.cats].map((c,i)=>`<button class="chip ${S.cat===c.CategoryID?'on':''}" onclick="pickCat(${i})">${esc(c.CategoryName)}</button>`).join('')}</div>
  <div class=grid id=grid></div>`;grid(true)}
function grid(anim){const open=S.shop.IsOpen!=='FALSE',q=S.q.trim().toLowerCase(),g=$('#grid');if(!g)return;
  const l=S.prods.map((p,i)=>({p,i})).filter(({p})=>(S.cat==='all'||p.CategoryID===S.cat)&&(!q||(p.Name+' '+(p.Description||'')).toLowerCase().includes(q)));
  g.classList.toggle('enter',!!anim);
  g.innerHTML=l.map(({p,i},k)=>`<div class="card ${p.IsAvailable?'':'sold'}" style="--d:${Math.min(k,8)*45}ms" onclick="${p.IsAvailable&&open?`detail(${i})`:`toast('${p.IsAvailable?'ร้านปิดอยู่':'สินค้าหมด'}')`}"><div class=pic>${p.ImageURL?`<img src="${esc(p.ImageURL)}" loading=lazy alt="${esc(p.Name)}" onerror="this.outerHTML='<div class=ph>🧋</div>'">`:'<div class=ph>🧋</div>'}${p.IsAvailable?'':'<em class=soldtag>หมด</em>'}</div><b>${esc(p.Name)}</b><div class=pr><span>${p.IsAvailable?baht(p.Price):'สินค้าหมด'}</span>${p.IsAvailable&&open?'<i class=plus>+</i>':''}</div></div>`).join('')||'<p class=empty>ไม่พบเมนูที่ค้นหา</p>'}
let D={i:0,q:1};
const val=n=>document.querySelector(`input[name=${n}]:checked`)?.value||'';
function detail(i){const p=S.prods[i],o=p.Options||DEF;D={i,q:1};
  const seg=(n,arr,type='radio')=>`<div class=seg>${arr.map(([l,v,d])=>`<label><input type=${type} name=${n} value="${esc(v)}" ${d?'checked':''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const sw=['ไม่หวาน','หวาน 25%','หวาน 50%','หวาน 75%','หวาน 100%'],ice=['ไม่ใส่น้ำแข็ง','น้ำแข็งน้อย','น้ำแข็งปกติ'];
  sheet(`${p.ImageURL?`<img class=x-dimg src="${esc(p.ImageURL)}" alt="" onerror="this.remove()">`:''}<h2>${esc(p.Name)}</h2><p class=mut>${esc(p.Description)}</p>
  <h3>ขนาด</h3>${seg('sz',o.sizes.map((s,k)=>[s.n+(+s.add?` +${+s.add}`:''),`${s.n}|${+s.add}`,k===0]))}
  <h3>ความหวาน</h3>${seg('sw',sw.map(s=>[s,s,s==='หวาน 50%']))}
  <h3>น้ำแข็ง</h3>${seg('ic',ice.map(s=>[s,s,s==='น้ำแข็งปกติ']))}
  ${(o.toppings||[]).length?`<h3>ท็อปปิ้ง</h3>${seg('tp',o.toppings.map(t=>[`${t.n} +${+t.add}`,`${t.n}|${+t.add}`,false]),'checkbox')}`:''}
  <h3>หมายเหตุ</h3><textarea id=nt rows=2 maxlength=200 placeholder="เช่น แยกน้ำแข็ง"></textarea>
  <div class=buy><div class=step><button onclick="dq(-1)" aria-label="ลดจำนวน">−</button><b id=qv>1</b><button onclick="dq(1)" aria-label="เพิ่มจำนวน">+</button></div><button class=btn id=add onclick="addCart(${i})"></button></div>`);
  $('#sheet').onchange=calc;calc()}
function unitOf(){const p=S.prods[D.i],sa=+val('sz').split('|')[1]||0,tp=[...document.querySelectorAll('input[name=tp]:checked')].reduce((a,c)=>a+(+c.value.split('|')[1]||0),0);return +p.Price+sa+tp}
function calc(){$('#qv').textContent=D.q;$('#add').textContent='เพิ่มลงตะกร้า · '+baht(unitOf()*D.q)}
function dq(d){D.q=Math.min(50,Math.max(1,D.q+d));calc()}
function addCart(i){const p=S.prods[i],tps=[...document.querySelectorAll('input[name=tp]:checked')].map(c=>c.value.split('|'));
  S.cart.push({pid:p.ProductID,name:p.Name,qty:D.q,opt:{size:val('sz').split('|')[0],sweet:val('sw'),ice:val('ic'),toppings:tps.map(t=>t[0])},note:$('#nt').value,unit:unitOf()});
  const rc=$('#add').getBoundingClientRect();save(true);closeSheet();fly(rc);toast('เพิ่มลงตะกร้าแล้ว')}
/* ----- cart ----- */
const total=()=>S.cart.reduce((a,i)=>a+i.unit*i.qty,0);
function cart(){$('#view').innerHTML=`<div class=page-h><h1>ตะกร้า</h1></div>`+(S.cart.length?S.cart.map((i,x)=>`<div class=item id=ci${x}><b>${esc(i.name)}</b><br><small>${[i.opt.size,i.opt.sweet,i.opt.ice,...i.opt.toppings].map(esc).join(', ')}${i.note?`<br>หมายเหตุ: ${esc(i.note)}`:''}</small>
  <div class=row><span class=step><button onclick="qty(${x},-1)" aria-label="ลดจำนวน">−</button><b>${i.qty}</b><button onclick="qty(${x},1)" aria-label="เพิ่มจำนวน">+</button></span><b>${baht(i.unit*i.qty)}</b></div></div>`).join('')+`<div class="row total"><span>ค่าสินค้า</span><b>${baht(total())}</b></div>${cartFoot()}`:`<div class=emptyv><div class=big>🧋</div><p>ตะกร้ายังว่างอยู่<br>เลือกเมนูที่ชอบได้เลย</p><button class=btn onclick="go('shop')">ดูเมนู</button></div>`)}
function qty(x,d){const it=S.cart[x];if(!it)return;it.qty=Math.min(50,it.qty+d);if(it.qty<1){const el=$('#ci'+x);S.cart.splice(x,1);save();if(el){el.classList.add('out');setTimeout(cart,230)}else cart();return}save();cart();const pb=$('#ci'+x+' .step b');pb&&pb.classList.add('x-pop')}
/* ----- checkout ----- */
let map,mk;
function checkout(){if(!S.cart.length)return;const c=S.me||{};S.pos=null;S.far=false;
  sheet(`<h2>จัดส่งที่ไหน</h2><p class=mut>ยอดสินค้า ${baht(total())} (ยังไม่รวมค่าส่ง)</p><div id=map></div><button class="btn ghost" style="margin-top:0" data-gps onclick="gps(this)">ใช้ตำแหน่งปัจจุบัน</button><p id=co class="mut center">แตะแผนที่เพื่อปักหมุด</p>
  <label class=f for=ph>เบอร์โทร</label><input id=ph type=tel inputmode=tel autocomplete=tel placeholder="08xxxxxxxx" value="${esc(c.Phone)}">
  <label class=f for=ad>ที่อยู่</label><input id=ad autocomplete=street-address placeholder="บ้านเลขที่ / รายละเอียดที่อยู่" value="${esc(c.Address)}">
  <label class=f for=lm>จุดสังเกต</label><input id=lm placeholder="เช่น หน้าเซเว่น" value="${esc(c.Landmark)}">
  <h3>ชำระเงิน</h3><div class=seg><label><input type=radio name=pm value=COD checked><span>เงินสดปลายทาง</span></label><label><input type=radio name=pm value=PROMPTPAY><span>PromptPay QR</span></label></div>
  <div class=box id=sum></div><button class=btn id=go onclick="place()">ยืนยันสั่งซื้อ</button>`);
  sum();setupMap();gps($('#sheet [data-gps]'),true)}
function setupMap(){
  if(!window.L){$('#map').textContent='โหลดแผนที่ไม่ได้ กรุณาใช้ปุ่มตำแหน่งปัจจุบัน';return}
  const sh=[+S.shop.ShopLat||13.7563,+S.shop.ShopLng||100.5018];map=L.map('map').setView(sh,14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  map.on('click',e=>pin(e.latlng));setTimeout(()=>map&&map.invalidateSize(),350)} // กันแผนที่เทาเพราะ sheet กำลังเลื่อนขึ้น
function pin(ll){if(!map)return;if(mk)mk.setLatLng(ll);else{mk=L.marker(ll,{draggable:true}).addTo(map);mk.on('dragend',()=>pin(mk.getLatLng()))}S.pos=ll;info(ll)}
function locate(ok,fail){const g=navigator.geolocation;
  g.getCurrentPosition(ok,e=>e.code===1?fail(e):g.getCurrentPosition(ok,fail,{enableHighAccuracy:false,timeout:10000,maximumAge:60000}),{enableHighAccuracy:true,timeout:8000})}
function gps(b,auto){if(!navigator.geolocation)return toast('ไม่รองรับ GPS');
  const h=b&&b.innerHTML,back=()=>{if(b&&b.isConnected){b.disabled=false;b.innerHTML=h}};
  if(b){b.disabled=true;b.innerHTML='<i class=x-spin></i>กำลังหาตำแหน่ง…'}
  locate(p=>{const l={lat:p.coords.latitude,lng:p.coords.longitude};if(!(auto&&S.pos)){if(map){map.setView(l,16);pin(l)}else if($('#co')){S.pos=l;info(l)}}back()},()=>{const c=S.me||{};
    if(auto&&!S.pos&&map&&+c.Latitude){const l={lat:+c.Latitude,lng:+c.Longitude};map.setView(l,16);pin(l);toast('หาตำแหน่งไม่ได้ ใช้ตำแหน่งที่บันทึกไว้')}else toast('หาตำแหน่งไม่ได้ กรุณาปักหมุดเอง');back()})}
async function place(){if(!S.pos){const m=$('#map');m&&(m.classList.remove('x-shake'),void m.offsetWidth,m.classList.add('x-shake'));return toast('กรุณาปักหมุดก่อน')}
  if(S.far)return toast('อยู่นอกระยะจัดส่ง กรุณาเลือกจุดอื่น');
  if(!/^0\d{8,9}$/.test($('#ph').value.replace(/\D/g,''))){const p=$('#ph');p.classList.remove('x-shake');void p.offsetWidth;p.classList.add('x-shake');return toast('เบอร์โทรไม่ถูกต้อง')}
  if(!$('#ad').value)return toast('กรอกที่อยู่จัดส่ง');
  const b=$('#go');if(b.disabled)return;b.disabled=true;b.innerHTML='<i class=x-spin></i>กำลังส่งออเดอร์…';// อ่านค่าฟอร์มก่อนส่ง (ผู้ใช้อาจปิดหน้าต่างระหว่างรอ)
  const f={items:S.cart.map(i=>({pid:i.pid,qty:i.qty,opt:i.opt,note:i.note})),phone:$('#ph').value,address:$('#ad').value,landmark:$('#lm').value,lat:S.pos.lat,lng:S.pos.lng,payment:val('pm')};
  try{const o=await api('createOrder',{key:orderKey(JSON.stringify(f)),...f});
    S.cart=[];S.idem=null;try{localStorage.removeItem('ld_idem')}catch(_){}save();loadOrders(true);S.me=Object.assign({},S.me,{Phone:f.phone,Address:f.address,Landmark:f.landmark});
    closeSheet();const pp=o.PaymentMethod==='PROMPTPAY';
    sheet(`<div class=center><div class=ok><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>สั่งซื้อสำเร็จ</h2><p class=mut>เลขที่ ${esc(o.OrderID)}</p></div><div class=x-wrap>${stepper('NEW')}<p class="x-hint center">ร้านจะได้รับออเดอร์ทันที ติดตามสถานะได้ที่แถบด้านล่าง</p></div>
    <div class=box><div class=row><span>ค่าส่ง (ประมาณ ${esc(o.DistanceKm)} กม. แบบเส้นตรง)</span><b>${baht(o.DeliveryFee)}</b></div><div class="row total"><span>ยอดสุทธิ</span><b>${baht(o.Total)}</b></div></div>
    ${pp?`<div class=box>${ppQr(o.Total,o.PromptPayId)}<p>โอนเข้า PromptPay: <b>${esc(o.PromptPayId)}</b></p><p class=mut>โอน ${baht(o.Total)} (ตรวจชื่อบัญชีก่อนโอน)</p><button class="btn ghost" onclick="navigator.clipboard.writeText('${esc(o.PromptPayId)}').then(()=>toast('คัดลอกเลขแล้ว'))">คัดลอกเลข PromptPay</button><button class=btn onclick="notify('${esc(o.OrderID)}',this)">แจ้งว่าโอนเงินแล้ว</button></div>`:''}
    <button class="btn ${pp?'ghost':''}" onclick="closeSheet();go('orders')">ดูคำสั่งซื้อ</button>`);confetti()
  }catch(e){toast(e.message);b.disabled=false;b.textContent='ยืนยันสั่งซื้อ';sum();loadOrders(true)}}
// Idempotency Key: เนื้อหาเดิม = key เดิม (แม้รีโหลด), แก้ตะกร้า/ข้อมูล = key ใหม่
function orderKey(sig){let x=S.idem;try{x=x||JSON.parse(localStorage.ld_idem||'null')}catch(_){}
  if(!x||x.sig!==sig)x={sig,key:crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)};
  S.idem=x;try{localStorage.ld_idem=JSON.stringify(x)}catch(_){}return x.key}
/* ----- me ----- */
const okPhone=v=>/^0\d{8,9}$/.test(String(v||'').replace(/\D/g,''));
const complete=c=>!!(c&&String(c.RecipientName||'').trim()&&okPhone(c.Phone)&&String(c.Address||'').trim()&&+c.Latitude&&+c.Longitude);
function fields(c){return`<label class=f for=p0>ชื่อผู้รับ *</label><input id=p0 autocomplete=name maxlength=80 value="${esc(c.RecipientName||c.DisplayName)}">
  <label class=f for=p1>เบอร์โทร *</label><input id=p1 type=tel inputmode=tel autocomplete=tel placeholder="08xxxxxxxx" value="${esc(c.Phone)}">
  <label class=f for=p2>ที่อยู่ *</label><input id=p2 autocomplete=street-address placeholder="บ้านเลขที่ / ซอย / หมู่บ้าน" value="${esc(c.Address)}">
  <label class=f for=p3>จุดสังเกต</label><input id=p3 placeholder="เช่น หน้าเซเว่น" value="${esc(c.Landmark)}">`}
function profile(pos){const d={name:$('#p0').value.trim(),phone:$('#p1').value.replace(/\D/g,''),address:$('#p2').value.trim(),landmark:$('#p3').value.trim()};
  if(!d.name)return toast('กรุณากรอกชื่อ'),null;if(!okPhone(d.phone))return toast('เบอร์โทรไม่ถูกต้อง'),null;if(!d.address)return toast('กรุณากรอกที่อยู่'),null;
  if(!pos)return toast('กรุณาระบุตำแหน่งจัดส่ง'),null;return{...d,lat:pos.lat,lng:pos.lng}}
function onboard(){S.pos=null;sheet(`<h2>ข้อมูลสำหรับจัดส่ง</h2><p class=mut>กรอกครั้งเดียวก่อนเริ่มสั่งซื้อ</p>${fields(S.me||{})}
  <label class=f>ตำแหน่งจัดส่ง *</label><div id=map></div><button class="btn ghost" data-gps onclick="gps(this)">ใช้ตำแหน่งปัจจุบัน</button><p id=co class="mut center">แตะแผนที่เพื่อปักหมุด</p>
  <button class=btn onclick="saveFirst(this)">บันทึกและเริ่มสั่งซื้อ</button>`);
  S.lock=true;$('#sheet .x').hidden=true;setupMap();gps($('#sheet [data-gps]'),true)}
function saveFirst(b){const d=profile(S.pos);if(!d)return;
  busy(b,'กำลังบันทึก…',()=>api('saveCustomer',d)).then(r=>{S.me=r;S.lock=false;closeSheet();toast('บันทึกแล้ว');setTimeout(offerInstall,800)}).catch(e=>toast(e.message))}
function me(){const c=S.me||{};S.mpos=+c.Latitude?{lat:+c.Latitude,lng:+c.Longitude}:null;$('#view').innerHTML=`<div class=page-h><h1>ฉัน</h1></div><div class="box row" style="justify-content:flex-start"><img class=avatar src="${esc(c.PictureURL)}" alt="" onerror="this.style.visibility='hidden'"><b style="font-size:18px">${esc(c.DisplayName)}</b></div>
  <h3>ข้อมูลส่วนตัวและการจัดส่ง</h3><div class=box>${fields(c)}</div>
  <h3>ตำแหน่งจัดส่ง</h3><div class=box><p id=mloc class=mut>${S.mpos?'✓ บันทึกตำแหน่งแล้ว':'ยังไม่ได้ระบุตำแหน่ง'}</p><button class="btn ghost" id=mbtn onclick="myLoc(this)">อัปเดตเป็นตำแหน่งปัจจุบัน</button></div>
  <button class=btn onclick="saveMe(this)">บันทึกข้อมูล</button>
  <h3>ช่วยเหลือและบัญชี</h3>${S.shop.ShopPhone?`<a class="btn ghost" href="tel:${esc(S.shop.ShopPhone)}">โทรหาร้าน</a>`:''}<button class="btn ghost" onclick="logout()">ออกจากระบบ</button>`;myLoc($('#mbtn'),true)}
function myLoc(b,auto){const m=$('#mloc');if(!navigator.geolocation)return auto?0:toast('ไม่รองรับ GPS');
  const h=b.innerHTML,back=()=>{b.disabled=false;b.innerHTML=h};
  b.disabled=true;b.innerHTML='<i class=x-spin></i>กำลังหาตำแหน่ง…';
  locate(p=>{if(!b.isConnected)return;S.mpos={lat:p.coords.latitude,lng:p.coords.longitude};back();m.textContent='✓ ใช้ตำแหน่งปัจจุบันแล้ว กด “บันทึกข้อมูล” เพื่อยืนยัน'},
    ()=>{if(!b.isConnected)return;back();m.textContent=S.mpos?'หาตำแหน่งปัจจุบันไม่ได้ ยังใช้ตำแหน่งที่บันทึกไว้':'หาตำแหน่งไม่ได้ กรุณาอนุญาตการเข้าถึงตำแหน่ง'})}
function saveMe(b){const d=profile(S.mpos);if(!d)return;
  busy(b,'กำลังบันทึก…',()=>api('saveCustomer',d)).then(r=>{S.me=r;toast('บันทึกแล้ว');setTimeout(()=>{b.classList.remove('x-ok');b.disabled=false;b.textContent='บันทึกข้อมูล'},900)}).catch(e=>toast(e.message))}
/* ----- bottom sheet ----- */
function sheet(h){const s=$('#sheet');if(map){map.remove();map=mk=null}s.dataset.k='';s.onchange=null;s.innerHTML=`<div role=dialog aria-modal=true><span class=grab></span><button class=x onclick="closeSheet()" aria-label="ปิด">✕</button>${h}</div>`;s.hidden=false;document.body.classList.add('x-sheet');document.body.style.overflow='hidden';s.onclick=e=>{if(e.target===s)closeSheet()}}
function closeSheet(){if(S.lock)return;const s=$('#sheet');s.hidden=true;s.onchange=null;S.det=null;s.dataset.k='';document.body.classList.remove('x-sheet');document.body.style.overflow='';if(map){map.remove();map=mk=null}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet()});
/* ===== v2: ANIMATION / ORDER TRACKING ===== */
let ap=0;
const bar=on=>{const b=$('#bar');if(!b)return;ap=Math.max(0,ap+(on?1:-1));
  if(ap>0){b.classList.remove('done');b.classList.add('on')}else{b.classList.add('done');setTimeout(()=>{if(!ap)b.classList.remove('on','done')},350)}};
async function api(a,d={},quiet){if(!quiet)bar(1);try{return await api0(a,d)}finally{if(!quiet)bar(0)}}
const STEPS=[['NEW','รอร้านรับ'],['ACCEPTED','รับออเดอร์'],['PREPARING','กำลังทำ'],['DELIVERING','กำลังส่ง'],['DONE','สำเร็จ']],IC=['⏳','✅','🧋','🛵','🎉'];
const HINT={NEW:'ร้านกำลังตรวจสอบออเดอร์ของคุณ',ACCEPTED:'ร้านรับออเดอร์แล้ว เตรียมทำเครื่องดื่มให้เร็วๆ นี้',PREPARING:'กำลังทำเครื่องดื่มให้คุณ 🧋',DELIVERING:'กำลังนำส่ง เตรียมรับได้เลย 🛵',DONE:'ส่งสำเร็จ ขอบคุณที่อุดหนุนนะ 💚'};
const ACTIVE=['NEW','ACCEPTED','PREPARING','DELIVERING'];
const nst=s=>({CONFIRMED:'ACCEPTED',COMPLETED:'DONE'}[s]||s),sid=id=>String(id).split('-').pop();
const when=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}),hm=t=>new Date(t).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
const ago=t=>{const m=Math.floor((Date.now()-new Date(t))/6e4);return m<1?'เมื่อสักครู่':m<60?m+' นาทีที่แล้ว':Math.floor(m/60)+' ชม. '+m%60+' นาทีที่แล้ว'};
const optLine=s=>{try{const o=JSON.parse(s||'{}');return [o.size,o.sweet,o.ice,...(o.toppings||[])].filter(Boolean).join(' · ')}catch(_){return ''}};
const cp=(v,m)=>navigator.clipboard?navigator.clipboard.writeText(v).then(()=>toast(m||'คัดลอกแล้ว'),()=>toast('คัดลอกไม่ได้')):toast('คัดลอกไม่ได้');
const kmD=(a,b,c,d)=>{const t=x=>x*Math.PI/180,h=Math.sin(t(c-a)/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(t(d-b)/2)**2;return 2*6371*Math.asin(Math.sqrt(h))};
const hasFee=()=>S.shop.DeliveryFee!==undefined&&S.shop.DeliveryFee!=='',fee=()=>+S.shop.DeliveryFee||0;

/* ปุ่ม: กำลังทำ (หมุน) -> สำเร็จ (✓ เขียว) */
async function busy(b,tx,fn){const h=b.innerHTML;b.disabled=true;b.classList.add('x-busy');b.innerHTML=`<i class=x-spin></i>${tx}`;
  try{const r=await fn();b.classList.replace('x-busy','x-ok');b.innerHTML='✓ สำเร็จ';return r}
  catch(e){b.classList.remove('x-busy');b.innerHTML=h;b.disabled=false;throw e}}
/* แก้วบินเข้าตะกร้า */
function fly(r){const t=$('#nav [data-t=cart]');if(!t||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const e=document.createElement('div'),a=t.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;e.className='x-fly';e.textContent='🧋';e.style.cssText=`left:${x}px;top:${y}px`;document.body.appendChild(e);
  requestAnimationFrame(()=>{e.style.transform=`translate(${a.left+a.width/2-x}px,${a.top+a.height/2-y}px) scale(.35)`;e.style.opacity='.25'});setTimeout(()=>e.remove(),750)}
document.addEventListener('load',e=>{if(e.target.tagName==='IMG')e.target.classList.add('x-loaded')},true);
const net=()=>{const o=$('#offline');if(o)o.hidden=navigator.onLine};addEventListener('online',net);addEventListener('offline',net);net();
addEventListener('online',()=>toast('กลับมาออนไลน์แล้ว'));
/* ===== PromptPay QR (สร้างฝั่งเครื่องลูกค้า ไม่ส่งข้อมูลออกนอก) ===== */
/*PP-START*/
const crc16=t=>{let c=0xFFFF;for(let i=0;i<t.length;i++){c^=t.charCodeAt(i)<<8;for(let k=0;k<8;k++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
function ppPayload(id,amount){
 id=String(id||'').replace(/\D/g,'');let t,v;
 if(id.length===10&&id[0]==='0'){t='01';v='0066'+id.slice(1)}
 else if(id.length===9){t='01';v='0066'+id}
 else if(id.length===11&&id.startsWith('66')){t='01';v='00'+id}
 else if(id.length===13&&id.startsWith('0066')){t='01';v=id}
 else if(id.length===13){t='02';v=id}
 else if(id.length===15){t='03';v=id}
 else return null;
 const tag=(k,x)=>k+String(x.length).padStart(2,'0')+x,a=+amount>0?(+amount).toFixed(2):'';
 const body='000201'+(a?'010212':'010211')+tag('29',tag('00','A000000677010111')+tag(t,v))+'5303764'+(a?tag('54',a):'')+'5802TH'+'6304';
 return body+crc16(body)}
/*PP-END*/
function ppQr(amount,id){
  try{const pl=typeof qrcode==='function'&&ppPayload(id,amount);if(!pl)return'';
    const q=qrcode(0,'M');q.addData(pl);q.make();
    return`<div class=qrbox>${q.createSvgTag({cellSize:4,margin:4,scalable:true})}<b>${baht(amount)}</b><small>สแกนจ่ายผ่านแอปธนาคาร</small></div>`}
  catch(_){return''}}
/* กระดาษสีปลิวตอนสั่งซื้อสำเร็จ */
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate)return;
  const cols=['#1D5A42','#2f8a66','#59d9a2','#f2a900','#ff7a59','#4db5ff'],x=innerWidth/2;
  for(let i=0;i<30;i++){const e=document.createElement('i'),a=-Math.PI/2+(Math.random()-.5)*2.4,v=130+Math.random()*230,dx=Math.cos(a)*v,dy=Math.sin(a)*v,r=(Math.random()-.5)*720;
    e.style.cssText=`position:fixed;left:${x}px;top:42%;width:8px;height:12px;border-radius:2px;pointer-events:none;z-index:500;background:${cols[i%cols.length]}`;document.body.appendChild(e);
    e.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(${r}deg)`,opacity:1,offset:.45},{transform:`translate(${dx*1.15}px,${dy+340}px) rotate(${r*2}deg)`,opacity:0}],{duration:1100+Math.random()*500,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>e.remove()}
  navigator.vibrate&&navigator.vibrate([30,40,30])}
const navH=()=>document.documentElement.style.setProperty('--navh',($('#nav').offsetHeight||64)+'px');navH();addEventListener('resize',navH);

/* ตัวติดตามสถานะ 5 ขั้น */
function stepper(st,compact){if(st==='CANCELLED')return '<div class=x-cancel>✕ ยกเลิกแล้ว</div>';
  const k=Math.max(0,STEPS.findIndex(s=>s[0]===st)),done=st==='DONE';
  return `<div class="x-steps${compact?' c':''}">${STEPS.map(([s,l],i)=>{const c=i<k||(done&&i===k)?'past':i===k?'now':'';return `<div class="x-s ${c}"><b>${c==='past'?'✓':c==='now'?IC[i]:''}</b><span>${l}</span></div>`}).join('')}</div>`}

/* ----- cart footer / checkout summary ----- */
function cartFoot(){const open=S.shop.IsOpen!=='FALSE';
  return (hasFee()?`<div class=row><span>ค่าส่ง (ประมาณ)</span><b>${baht(fee())}</b></div><div class="row total"><span>ยอดโดยประมาณ</span><b>${baht(total()+fee())}</b></div>`:'')
   +`<small>${hasFee()?'ค่าส่งจะยืนยันอีกครั้งตอนสั่งซื้อ':'ค่าจัดส่งคำนวณตอนยืนยันสั่งซื้อ'}</small>`+(open?'':'<div class=x-warn>ร้านปิดอยู่ ยังสั่งซื้อไม่ได้</div>')
   +`<button class=btn ${open?'':'disabled'} onclick="checkout()">ดำเนินการสั่งซื้อ</button>`}
function sum(){const b=$('#sum');if(!b)return;if(!hasFee()){b.hidden=true;return}
  const f=fee();b.innerHTML=`<div class=row><span>ค่าสินค้า</span><b>${baht(total())}</b></div><div class=row><span>ค่าส่ง</span><b>${S.pos?baht(f):'คำนวณหลังปักหมุด'}</b></div><div class="row total"><span>ยอดสุทธิ</span><b>${baht(total()+(S.pos?f:0))}</b></div>`;
  const g=$('#go');if(g&&!g.disabled)g.textContent='ยืนยันสั่งซื้อ'+(S.pos?' · '+baht(total()+f):'')}
function info(ll){const s=S.shop,d=(s.ShopLat&&s.ShopLng)?kmD(+s.ShopLat,+s.ShopLng,ll.lat,ll.lng):null,mx=+s.MaxKm||Infinity;
  S.far=d!==null&&d>mx;const co=$('#co');co.classList.remove('x-bad','x-good');co.classList.add(S.far?'x-bad':'x-good');
  co.textContent=d===null?'ปักหมุดแล้ว':S.far?`ไกลเกินระยะจัดส่ง (${d.toFixed(1)} กม. / สูงสุด ${mx} กม.)`:`ปักหมุดแล้ว · ห่างจากร้านประมาณ ${d.toFixed(1)} กม.`;sum()}

/* ----- orders ----- */
function ordCard(o,k,anim){const st=o.OrderStatus,[t,c]=ORD[st]||[st,''],its=o.items||[],live=ACTIVE.includes(st);
  const names=its.slice(0,2).map(i=>`${esc(i.name)} ×${i.qty}`).join(', ')+(its.length>2?` +${its.length-2}`:'');
  const warn=o.PaymentMethod==='PROMPTPAY'&&o.PaymentStatus==='PENDING'&&st!=='CANCELLED';
  return `<div class="ord x-ord${anim?' x-in':''}${S.pulse===o.OrderID?' x-flash':''}" style="--d:${Math.min(k,6)*50}ms" onclick="orderSheet('${esc(o.OrderID)}')">
  <div class=row><b>#${esc(sid(o.OrderID))}</b><span class="pill ${c}">${esc(t)}</span></div>${stepper(st,!live)}${live?`<p class=x-hint>${HINT[st]}</p>`:''}
  <div class=x-names>${names}</div>${warn?'<div class=x-warn>⚠️ ยังไม่ได้โอน แตะเพื่อดูวิธีชำระเงิน</div>':''}
  <div class=row><span><small>${when(o.CreatedAt)}</small><br>${esc(PM[o.PaymentMethod]||o.PaymentMethod)}, ${esc(PAY[o.PaymentStatus]||o.PaymentStatus)}</span><b>${baht(o.Total)}</b></div></div>`}
function renderOrders(anim){const el=$('#ol');if(!el||S.tab!=='orders')return;
  el.innerHTML=S.orders.map((o,k)=>ordCard(o,k,anim)).join('')||`<div class=emptyv><div class=big>🧾</div><p>ยังไม่มีคำสั่งซื้อ</p><button class=btn onclick="go('shop')">สั่งเครื่องดื่มแก้วแรก</button></div>`;S.pulse=null}
function orders(){$('#view').innerHTML=`<div class="page-h x-h"><h1>คำสั่งซื้อ</h1><button id=rf class=x-rf onclick="loadOrders()" aria-label="รีเฟรช">↻</button></div><div id=ol>${S.ost?'':'<div class="sk" style="height:132px;margin:10px 0"></div>'.repeat(3)}</div>`;if(S.ost)renderOrders(true)}
let lq=Promise.resolve(),lbusy=0; // โหลดทีละรอบ กันผลเก่าทับผลใหม่
function loadOrders(quiet){lbusy++;return lq=lq.then(()=>fetchOrders(quiet)).finally(()=>lbusy--)}
async function fetchOrders(quiet){const rf=$('#rf');rf&&rf.classList.add('x-turn');
  try{const list=await api('orders',{},quiet),prev=S.ost,now={};list.forEach(o=>now[o.OrderID]=nst(o.OrderStatus));
    if(prev)list.forEach(o=>{const a=prev[o.OrderID],b=now[o.OrderID];if(a&&a!==b){S.pulse=o.OrderID;toast(`#${sid(o.OrderID)} · ${(ORD[b]||[b])[0]}`);navigator.vibrate&&navigator.vibrate(b==='DELIVERING'||b==='DONE'?[120,60,120]:80)}});
    const sg=JSON.stringify(list),ch=sg!==S.sig;S.sig=sg;S.ost=now;S.orders=list;renderTrack();
    if(ch||!quiet)renderOrders(false);
    if(ch&&S.det&&!$('#sheet').hidden&&$('#sheet').dataset.k==='ord')orderSheet(S.det)
  }catch(e){if(!quiet)toast(e.message);const el=$('#ol');if(el&&!S.ost)el.innerHTML='<p class=empty>โหลดไม่สำเร็จ <button class=btn onclick="loadOrders()">ลองใหม่</button></p>'}
  finally{rf&&rf.classList.remove('x-turn')}}
function renderTrack(){const t=$('#track'),act=S.orders.filter(o=>ACTIVE.includes(o.OrderStatus)),a=act[0];
  document.body.classList.toggle('x-has',!!a);if(!a){t.hidden=true;return}
  const k=STEPS.findIndex(s=>s[0]===a.OrderStatus);t.hidden=false;
  t.innerHTML=`<span class=x-ti>${IC[k]||'🧋'}</span><div><b>#${esc(sid(a.OrderID))} · ${esc((ORD[a.OrderStatus]||[''])[0])}${act.length>1?` (+${act.length-1})`:''}</b><small>${HINT[a.OrderStatus]||''}</small></div><em>›</em><i class=x-bar><u style="width:${(k+1)/STEPS.length*100}%"></u></i>`;
  t.onclick=()=>orderSheet(a.OrderID)}
function startPoll(){S.last=Date.now();
  setInterval(()=>{if(document.hidden||!S.me||lbusy||!navigator.onLine)return;if(S.tab==='orders'||S.orders.some(o=>ACTIVE.includes(o.OrderStatus)))loadOrders(true)},20000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden||!S.me)return;loadOrders(true);if(Date.now()-S.last>18e4)refreshShop()})}
async function refreshShop(){try{const [m,p]=await Promise.all([api('login',{},1),api('products',{},1)]);if(!$('#sheet').hidden)return;S.shop=m.shop;S.prods=p;S.last=Date.now();reprice();save();if(S.tab==='shop')shop();else if(S.tab==='cart')cart()}catch(_){}}

/* ----- order detail sheet ----- */
function orderSheet(id){const o=S.orders.find(x=>x.OrderID===id);if(!o)return;
  const s=$('#sheet');if(S.det===id&&s.dataset.k==='ord'&&!s.hidden){const b=$('#sheet .x-body');if(b){b.innerHTML=orderBody(o);return}}
  sheet(`<div class=x-body>${orderBody(o)}</div>`);S.det=id;s.dataset.k='ord'}
function orderBody(o){const id=esc(o.OrderID),st=o.OrderStatus,[t,c]=ORD[st]||[st,''],live=ACTIVE.includes(st),pp=o.PaymentMethod==='PROMPTPAY',pid=S.shop.PromptPayId;
  const lg=(o.logs&&o.logs.length?o.logs:[{s:'NEW',t:o.CreatedAt}]).slice().sort((a,b)=>new Date(a.t)-new Date(b.t));
  const pay=pp&&st!=='CANCELLED'&&['PENDING','VERIFYING'].includes(o.PaymentStatus)?`<div class=box>${pid?ppQr(o.Total,pid):''}<p>โอนเข้า PromptPay: <b>${esc(pid||'-')}</b></p><p class=mut>ยอดที่ต้องโอน ${baht(o.Total)}</p>${pid?`<button class="btn ghost" onclick="cp(S.shop.PromptPayId,'คัดลอกเลขแล้ว')">คัดลอกเลข PromptPay</button>`:''}${o.PaymentStatus==='PENDING'?`<button class=btn onclick="notify('${id}',this)">แจ้งว่าโอนเงินแล้ว</button>`:'<div class=x-info>✓ แจ้งโอนแล้ว รอร้านตรวจสอบ</div>'}</div>`:'';
  return `<div class=x-top><div><h2 style="margin:0">ออเดอร์ #${esc(sid(o.OrderID))}</h2><small class=mut>${when(o.CreatedAt)} · ${ago(o.CreatedAt)}</small></div><span class="pill ${c}">${esc(t)}</span></div>
  <div class=x-wrap>${stepper(st)}${HINT[st]?`<p class="x-hint center">${HINT[st]}</p>`:''}</div>${pay}
  <h3>ความคืบหน้า</h3><ul class=x-tl>${lg.map((l,i)=>`<li class="${i===lg.length-1?'cur':''}"><b></b><span>${esc((ORD[l.s]||[l.s])[0])}</span><small>${hm(l.t)}</small></li>`).join('')}</ul>
  <h3>รายการ</h3><div class=box>${(o.items||[]).map(i=>`<div class=x-it><div><b>${esc(i.name)}</b> × ${i.qty}<small>${esc(optLine(i.opt))}${i.note?`<br>หมายเหตุ: ${esc(i.note)}`:''}</small></div><b>${baht(i.total)}</b></div>`).join('')}
   <div class=row><span>ค่าสินค้า</span><b>${baht(o.Subtotal)}</b></div><div class=row><span>ค่าส่ง</span><b>${baht(o.DeliveryFee)}</b></div><div class="row total"><span>ยอดสุทธิ</span><b>${baht(o.Total)}</b></div></div>
  <h3>จัดส่งที่</h3><div class=box><p>${esc(o.Address)}</p>${o.Landmark?`<p class=mut>จุดสังเกต: ${esc(o.Landmark)}</p>`:''}<p class=mut>โทร ${esc(o.Phone)}</p></div>
  <h3>การชำระเงิน</h3><div class=box><div class=row><span>${esc(PM[o.PaymentMethod]||o.PaymentMethod)}</span><b>${esc(PAY[o.PaymentStatus]||o.PaymentStatus)}</b></div></div>
  <div class=x-acts>${st==='NEW'?`<button class="btn ghost x-danger" onclick="cancelOrd('${id}',this)">ยกเลิกออเดอร์</button>`:''}${S.shop.ShopPhone&&live?`<a class="btn ghost" href="tel:${esc(S.shop.ShopPhone)}">โทรหาร้าน</a>`:''}<button class="btn ${live?'ghost':''}" onclick="reorder('${id}')">สั่งซ้ำ</button><button class="btn ghost" onclick="cp('${id}','คัดลอกเลขออเดอร์แล้ว')">คัดลอกเลขออเดอร์</button></div>`}
function cancelOrd(id,b){
  if(!b.dataset.arm){b.dataset.arm=1;b.dataset.h=b.textContent;b.textContent='แตะอีกครั้งเพื่อยืนยันยกเลิก';b.classList.add('armed');
    setTimeout(()=>{if(b.isConnected&&b.dataset.arm&&!b.disabled){delete b.dataset.arm;b.textContent=b.dataset.h;b.classList.remove('armed')}},4000);return}
  busy(b,'กำลังยกเลิก…',()=>api('cancelOrder',{orderId:id})).then(()=>{toast('ยกเลิกออเดอร์แล้ว');return loadOrders(true)}).catch(e=>{toast(e.message);delete b.dataset.arm;loadOrders(true)})}
function reorder(id){const o=S.orders.find(x=>x.OrderID===id);if(!o)return;let n=0,sk=0;
  (o.items||[]).forEach(it=>{const p=S.prods.find(x=>x.ProductID===it.pid);if(!p||!p.IsAvailable){sk++;return}
    let op={};try{op=JSON.parse(it.opt||'{}')}catch(_){}
    const cfg=p.Options||DEF,sz=cfg.sizes.find(s=>s.n===op.size)||cfg.sizes[0],tps=(op.toppings||[]).map(nm=>(cfg.toppings||[]).find(t=>t.n===nm)).filter(Boolean);
    S.cart.push({pid:p.ProductID,name:p.Name,qty:Math.min(50,+it.qty||1),opt:{size:sz.n,sweet:op.sweet||'หวาน 50%',ice:op.ice||'น้ำแข็งปกติ',toppings:tps.map(t=>t.n)},note:it.note||'',unit:+p.Price+(+sz.add||0)+tps.reduce((a,t)=>a+(+t.add||0),0)});n++});
  if(!n)return toast('เมนูในออเดอร์นี้หมดหรือปิดขายแล้ว');
  save(true);closeSheet();toast(`เพิ่ม ${n} รายการลงตะกร้าแล้ว`+(sk?` (ข้าม ${sk} รายการที่หมด)`:''));go('cart')}
function notify(id,b){busy(b,'กำลังแจ้ง…',()=>api('notifyPaid',{orderId:id})).then(()=>{toast('แจ้งโอนแล้ว');setTimeout(()=>{b.innerHTML='แจ้งโอนแล้ว รอร้านตรวจสอบ';b.classList.remove('x-ok')},900);loadOrders(true)}).catch(e=>toast(e.message))}

/* ===== PWA INSTALL ===== */
let dip=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||document.referrer.startsWith('android-app://');
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/android/i.test(navigator.userAgent),inLine=/\bLine\//i.test(navigator.userAgent);
const skipped=()=>{try{return sessionStorage.ld_skipgate==='1'}catch(_){return false}};
const needGate=()=>isAndroid&&!isStandalone()&&!inLine&&!skipped(); // Android + เบราว์เซอร์ธรรมดา = ต้องติดตั้งก่อน (ข้ามได้ถ้าเครื่องติดตั้งไม่ได้)
let gateWaited=false,installing=false;
function skipGate(){try{sessionStorage.ld_skipgate='1'}catch(_){}init()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;if(needGate())renderGate();else if(S.me)offerInstall()});
window.addEventListener('appinstalled',()=>{localStorage.ld_installed=1;hideInstall();if(needGate())renderGate()});
function renderGate(){document.body.classList.add('gate');
  const skip=`<button class="btn ghost" onclick="skipGate()">ใช้งานบนเบราว์เซอร์ไปก่อน</button>`;
  const body=dip?`<p>ติดตั้งแอปลงเครื่องก่อน เพื่อสั่งซื้อได้รวดเร็วจากหน้าจอโฮม</p><button class=btn onclick="doInstall()">ติดตั้งแอป</button>`
   :installing&&!localStorage.ld_installed?`<p>กำลังติดตั้ง… รอสักครู่ แล้วเปิด <b>LOCAL DRINK</b> จากลิ้นชักแอป</p><button class="btn ghost" onclick="location.reload()">หาแอปไม่เจอ ลองใหม่</button>${skip}`
   :localStorage.ld_installed?`<p>ติดตั้งแอปแล้ว กรุณาเปิด <b>LOCAL DRINK</b> จากไอคอนบนหน้าจอโฮมหรือในลิ้นชักแอป</p><button class="btn ghost" onclick="localStorage.removeItem('ld_installed');location.reload()">หาแอปไม่เจอ ลองติดตั้งใหม่</button>${skip}`
   :gateWaited?`<p>ถ้ายังไม่ได้ติดตั้ง: เปิดลิงก์นี้ด้วย Chrome แล้วกดเมนู <b>⋮</b> → <b>ติดตั้งแอป</b> (หรือ <b>เพิ่มไปยังหน้าจอหลัก</b>)</p><p>ถ้าติดตั้งแล้ว: เปิดจากไอคอน <b>LOCAL DRINK</b> บนหน้าจอโฮม</p>${skip}`
   :`<div class=sk style="height:60px"></div>`;
  $('#view').innerHTML=`<div class=page-h><h1>LOCAL DRINK</h1><div style="margin-top:12px">${body}</div></div>`}
function hideInstall(){const el=$('#pwa');if(el)el.hidden=true}
function skipInstall(){localStorage.ld_pwa_skip=Date.now()+7*864e5;hideInstall()} // เลื่อนถามใหม่ใน 7 วัน
async function doInstall(){if(!dip)return;dip.prompt();try{const r=await dip.userChoice;if(r.outcome==='accepted')installing=true}catch(_){}dip=null;hideInstall();if(needGate())renderGate()}
function offerInstall(){
  if(S.lock||isStandalone()||localStorage.ld_installed||(+localStorage.ld_pwa_skip||0)>Date.now()||inLine)return;
  if(!dip&&!isIOS())return;
  let el=$('#pwa');if(!el){el=document.createElement('div');el.id='pwa';document.body.appendChild(el)}
  el.innerHTML=`<div><b>ติดตั้ง LOCAL DRINK ลงเครื่อง</b><p class=mut>สั่งง่ายขึ้นจากหน้าจอโฮม ไม่ต้องเปิดลิงก์ใหม่ทุกครั้ง</p>`+
   (dip?`<button class=btn onclick="doInstall()">ติดตั้งเลย</button>`:`<p>กดปุ่มแชร์ <b>⎙</b> ที่แถบเบราว์เซอร์ แล้วเลือก <b>"เพิ่มที่คั่นหน้า"</b> หรือ <b>"เพิ่มไปยังหน้าจอโฮม"</b> ครั้งต่อไปเปิดจากที่คั่นหน้า/ไอคอนได้เลย</p>`)+
   `<button class="btn ghost" onclick="skipInstall()">ไว้ทีหลัง</button></div>`;
  el.hidden=false}
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
init();
