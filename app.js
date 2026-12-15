/* ===== CONFIG ===== */
const CFG={LIFF_ID:'2013203664-T6YI74D4',API:'https://script.google.com/macros/s/AKfycbyp4V70WDv3L7Z6tB3rc79TVqOzd7iP7cL1sfgXhnKeNYcIelhTsXGFY6FvNg53z_mg/exec'};
const S={tab:'shop',cats:[],prods:[],cat:'all',shop:{},cart:JSON.parse(localStorage.ld_cart||'[]'),me:null,tok:null,orders:[],pos:null};
const $=s=>document.querySelector(s),baht=n=>'฿'+Number(n).toLocaleString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2500)};
const save=()=>{localStorage.ld_cart=JSON.stringify(S.cart);const n=S.cart.reduce((a,i)=>a+i.qty,0);$('#badge').hidden=!n;$('#badge').textContent=n};
async function api(action,data={}){ // text/plain หลีกเลี่ยง CORS preflight ของ GAS
  const r=await fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action,idToken:S.tok,data})});
  const j=await r.json();
  if(!j.success){
    // ID Token หมดอายุ -> login ใหม่อัตโนมัติ
    if(/LINE Token|ไม่พบการเข้าสู่ระบบ/.test(j.error||'')){try{liff.logout()}catch(_){}liff.login({redirectUri:location.href});throw new Error('เซสชันหมดอายุ กำลังเข้าสู่ระบบใหม่…')}
    throw new Error(j.error||'เกิดข้อผิดพลาด')}
  return j.data}
const openExt=()=>liff.openWindow({url:location.origin+location.pathname,external:true});
function forceExternal(){
  $('#view').innerHTML=`<h1>LOCAL DRINK</h1><p>กรุณาเปิดร้านในเบราว์เซอร์เพื่อสั่งซื้อ</p><button class=btn onclick="openExt()">เปิดในเบราว์เซอร์</button>`;
  try{openExt()}catch(_){}}
async function init(){
  if(needGate()){renderGate();setTimeout(()=>{if(needGate()&&!dip){gateWaited=true;renderGate()}},3000);return}
  try{await liff.init({liffId:CFG.LIFF_ID,withLoginOnExternalBrowser:true});
    if(liff.isInClient()){forceExternal();return}
    if(!liff.isLoggedIn()){liff.login();return}
    S.tok=liff.getIDToken();
    const [m,c,p]=await Promise.all([api('login',{}),api('categories'),api('products')]);
    S.me=m.customer;S.shop=m.shop;S.cats=c;S.prods=p;save();go('shop');setInterval(()=>S.tab==='orders'&&loadOrders(),20000);setTimeout(offerInstall,1500)
  }catch(e){$('#view').innerHTML=`<h1>เข้าสู่ระบบไม่สำเร็จ</h1><p>${esc(e.message)}</p><button class=btn onclick="liff.login()">เข้าสู่ระบบด้วย LINE</button>`}}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
function go(t){S.tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));({shop,cart,orders:()=>{orders();loadOrders()},me})[t]()}
function pickCat(i){S.cat=[{CategoryID:'all'},...S.cats][i].CategoryID;shop()}
function shop(){const open=S.shop.IsOpen!=='FALSE';
  $('#view').innerHTML=`<h1>${esc(S.shop.ShopName||'LOCAL DRINK')}</h1><span class=tag>${open?'เปิดรับออเดอร์':'ร้านปิด'}</span><p>${esc(S.shop.Welcome)}</p>
  <div class=chips>${[{CategoryID:'all',CategoryName:'ทั้งหมด'},...S.cats].map((c,i)=>`<button class="chip ${S.cat===c.CategoryID?'on':''}" onclick="pickCat(${i})">${esc(c.CategoryName)}</button>`).join('')}</div>
  <div class=grid>${S.prods.map((p,i)=>({p,i})).filter(({p})=>S.cat==='all'||p.CategoryID===S.cat).map(({p,i})=>`<div class="card ${p.IsAvailable?'':'sold'}" onclick="${p.IsAvailable&&open?`detail(${i})`:`toast('${p.IsAvailable?'ร้านปิดอยู่':'สินค้าหมด'}')`}"><img src="${esc(p.ImageURL)}" loading=lazy alt=""><b>${esc(p.Name)}</b><div>${p.IsAvailable?baht(p.Price):'สินค้าหมด'}</div></div>`).join('')}</div>`}
function detail(i){const p=S.prods[i],o=p.Options||{sizes:[{n:'M',add:0},{n:'L',add:10}],toppings:[{n:'ไข่มุก',add:10}]};
  const sw=['ไม่หวาน','หวาน 25%','หวาน 50%','หวาน 75%','หวาน 100%'],ice=['ไม่ใส่น้ำแข็ง','น้ำแข็งน้อย','น้ำแข็งปกติ'];
  sheet(`<h2>${esc(p.Name)}</h2><p>${esc(p.Description)}</p>
  <select id=sz>${o.sizes.map(s=>`<option value="${esc(s.n)}|${+s.add}">${esc(s.n)} (+${+s.add})</option>`).join('')}</select>
  <select id=sw>${sw.map(s=>`<option ${s==='หวาน 50%'?'selected':''}>${s}</option>`).join('')}</select>
  <select id=ic>${ice.map(s=>`<option ${s==='น้ำแข็งปกติ'?'selected':''}>${s}</option>`).join('')}</select>
  ${(o.toppings||[]).map(t=>`<label class=row><span><input type=checkbox class=tp value="${esc(t.n)}|${+t.add}" style="width:auto"> ${esc(t.n)} (+${+t.add})</span></label>`).join('')}
  <textarea id=nt placeholder="หมายเหตุเพิ่มเติม"></textarea><input id=q type=number min=1 value=1>
  <button class=btn onclick="addCart(${i})">เพิ่มลงตะกร้า</button>`)}
function addCart(i){const p=S.prods[i],[sn,sa]=$('#sz').value.split('|'),tps=[...document.querySelectorAll('.tp:checked')].map(c=>c.value.split('|'));
  S.cart.push({pid:p.ProductID,name:p.Name,qty:Math.max(1,+$('#q').value|0),opt:{size:sn,sweet:$('#sw').value,ice:$('#ic').value,toppings:tps.map(t=>t[0])},note:$('#nt').value,unit:+p.Price+ +sa+tps.reduce((a,t)=>a+ +t[1],0)});
  save();closeSheet();toast('เพิ่มลงตะกร้าแล้ว')}
const total=()=>S.cart.reduce((a,i)=>a+i.unit*i.qty,0);
function cart(){$('#view').innerHTML=`<h1>ตะกร้า</h1>`+(S.cart.length?S.cart.map((i,x)=>`<div class=card style="margin:8px 0"><b>${esc(i.name)}</b> <small>${esc(i.opt.size)}, ${esc(i.opt.sweet)}, ${esc(i.opt.ice)} ${esc(i.opt.toppings.join(','))}</small>
  <div class=row><span><button class=chip onclick="qty(${x},-1)">−</button> ${i.qty} <button class=chip onclick="qty(${x},1)">+</button></span><b>${baht(i.unit*i.qty)}</b></div></div>`).join('')+`<div class=row><b>รวม</b><b>${baht(total())}</b></div><button class=btn onclick="checkout()">ดำเนินการสั่งซื้อ</button>`:'<p>ตะกร้าว่าง เลือกเมนูที่หน้าร้านได้เลย</p>')}
function qty(x,d){S.cart[x].qty+=d;if(S.cart[x].qty<1)S.cart.splice(x,1);save();cart()}
let map,mk;
function checkout(){const c=S.me||{};S.pos=null;
  sheet(`<h2>จัดส่งที่ไหน</h2><div id=map></div><button class="btn ghost" onclick="gps()">ใช้ตำแหน่งปัจจุบัน</button><p id=co>ยังไม่ได้ปักหมุด</p>
  <input id=ph placeholder="เบอร์โทร" value="${esc(c.Phone)}"><input id=ad placeholder="บ้านเลขที่ / รายละเอียดที่อยู่" value="${esc(c.Address)}"><input id=lm placeholder="จุดสังเกต" value="${esc(c.Landmark)}">
  <h2>ชำระเงิน</h2><select id=pm><option value=COD>เงินสดปลายทาง</option><option value=PROMPTPAY>PromptPay QR</option></select>
  <button class=btn id=go onclick="place()">ยืนยันสั่งซื้อ</button>`);
  const sh=[+S.shop.ShopLat||13.7563,+S.shop.ShopLng||100.5018];map=L.map('map').setView(sh,14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  map.on('click',e=>pin(e.latlng))}
function pin(ll){if(mk)mk.setLatLng(ll);else{mk=L.marker(ll,{draggable:true}).addTo(map);mk.on('dragend',()=>pin(mk.getLatLng()))}S.pos=ll;$('#co').textContent=`พิกัด ${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`}
function gps(){navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{const l={lat:p.coords.latitude,lng:p.coords.longitude};map.setView(l,16);pin(l)},()=>toast('ไม่อนุญาต GPS กรุณาปักหมุดเอง')):toast('ไม่รองรับ GPS')}
async function place(){if(!S.pos)return toast('กรุณาปักหมุดก่อน');if(!$('#ph').value||!$('#ad').value)return toast('กรอกเบอร์โทรและที่อยู่');
  const b=$('#go');b.disabled=true;S.key=S.key||crypto.randomUUID(); // Idempotency Key คงเดิมเมื่อลองส่งซ้ำ
  try{const o=await api('createOrder',{key:S.key,items:S.cart.map(i=>({pid:i.pid,qty:i.qty,opt:i.opt,note:i.note})),phone:$('#ph').value,address:$('#ad').value,landmark:$('#lm').value,lat:S.pos.lat,lng:S.pos.lng,payment:$('#pm').value});
    S.cart=[];S.key=null;save();
    sheet(`<h2>สั่งซื้อสำเร็จ</h2><p>เลขที่ ${esc(o.OrderID)}<br>ยอดสุทธิ ${baht(o.Total)} (ค่าส่ง ${baht(o.DeliveryFee)}, ระยะประมาณ ${esc(o.DistanceKm)} กม. แบบเส้นตรง)</p>${o.PaymentMethod==='PROMPTPAY'?`<p>PromptPay: ${esc(o.PromptPayId)}<br><b>โอน ${baht(o.Total)}</b> (ตรวจชื่อบัญชีก่อนโอน)</p><button class=btn onclick="api('notifyPaid',{orderId:'${esc(o.OrderID)}'}).then(()=>toast('แจ้งโอนแล้ว')).catch(e=>toast(e.message))">แจ้งว่าโอนเงินแล้ว</button>`:''}<button class=btn onclick="closeSheet();go('orders')">ดูคำสั่งซื้อ</button>`)
  }catch(e){toast(e.message);b.disabled=false}}
function orders(){$('#view').innerHTML=`<h1>คำสั่งซื้อ</h1><div id=ol>กำลังโหลด…</div>`}
async function loadOrders(){try{S.orders=await api('orders');const el=$('#ol');if(el)el.innerHTML=S.orders.map(o=>`<div class=card style="margin:8px 0"><b>${esc(o.OrderID)}</b> <span class=tag>${esc(o.OrderStatus)}</span><div class=row><span>${new Date(o.CreatedAt).toLocaleString('th-TH')}<br>${esc(o.PaymentMethod)} · ${esc(o.PaymentStatus)}</span><b>${baht(o.Total)}</b></div></div>`).join('')||'ยังไม่มีคำสั่งซื้อ'}catch(e){toast(e.message)}}
function me(){const c=S.me||{};$('#view').innerHTML=`<h1>ฉัน</h1><div class=row><img src="${esc(c.PictureURL)}" width=64 height=64 style="border-radius:50%" alt=""><b>${esc(c.DisplayName)}</b></div>
  <input id=p1 placeholder="เบอร์โทร" value="${esc(c.Phone)}"><input id=p2 placeholder="ที่อยู่" value="${esc(c.Address)}"><input id=p3 placeholder="จุดสังเกต" value="${esc(c.Landmark)}">
  <button class=btn onclick="saveMe()">บันทึก</button><button class="btn ghost" onclick="liff.logout();location.reload()">ออกจากระบบ</button>`}
async function saveMe(){try{S.me=await api('saveCustomer',{phone:$('#p1').value,address:$('#p2').value,landmark:$('#p3').value});toast('บันทึกแล้ว')}catch(e){toast(e.message)}}
function sheet(h){const s=$('#sheet');s.innerHTML=`<div>${h}<button class="btn ghost" onclick="closeSheet()">ปิด</button></div>`;s.hidden=false}
function closeSheet(){$('#sheet').hidden=true;if(map){map.remove();map=mk=null}}
/* ===== PWA INSTALL PROMPT ===== แนะนำติดตั้งเมื่อเปิดในเบราว์เซอร์ภายนอก */
let dip=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/android/i.test(navigator.userAgent),inLine=/\bLine\//i.test(navigator.userAgent);
const needGate=()=>isAndroid&&!isStandalone()&&!inLine; // Android + เบราว์เซอร์ธรรมดา = ต้องติดตั้งก่อน
let gateWaited=false,installing=false;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;if(needGate())renderGate();else if(S.me)offerInstall()});
window.addEventListener('appinstalled',()=>{localStorage.ld_installed=1;hideInstall();if(needGate())renderGate()});
function renderGate(){document.body.classList.add('gate');
  const body=dip?`<p>ต้องติดตั้งแอปลงเครื่องก่อน จึงจะสั่งซื้อได้</p><button class=btn onclick="doInstall()">ติดตั้งแอป</button>`
   :installing&&!localStorage.ld_installed?`<p>กำลังติดตั้ง… รอสักครู่ แล้วเปิด <b>LOCAL DRINK</b> จากลิ้นชักแอป</p><button class="btn ghost" onclick="location.reload()">หาแอปไม่เจอ ลองใหม่</button>`
   :localStorage.ld_installed?`<p>ติดตั้งแอปแล้ว กรุณาเปิด <b>LOCAL DRINK</b> จากไอคอนบนหน้าจอโฮมหรือในลิ้นชักแอป</p><button class="btn ghost" onclick="localStorage.removeItem('ld_installed');location.reload()">หาแอปไม่เจอ ลองติดตั้งใหม่</button>`
   :gateWaited?`<p>ถ้ายังไม่ได้ติดตั้ง: เปิดลิงก์นี้ด้วย Chrome แล้วกดเมนู <b>⋮</b> → <b>ติดตั้งแอป</b></p><p>ถ้าติดตั้งแล้ว: เปิดจากไอคอน <b>LOCAL DRINK</b> บนหน้าจอโฮม</p>`
   :`<p>กำลังตรวจสอบ…</p>`;
  $('#view').innerHTML=`<h1>LOCAL DRINK</h1>${body}`}
function hideInstall(){const el=$('#pwa');if(el)el.hidden=true}
function skipInstall(){localStorage.ld_pwa_skip=Date.now()+7*864e5;hideInstall()} // เลื่อนถามใหม่ใน 7 วัน
async function doInstall(){if(!dip)return;dip.prompt();try{const r=await dip.userChoice;if(r.outcome==='accepted')installing=true}catch(_){}dip=null;hideInstall();if(needGate())renderGate()}
function offerInstall(){
  if(isStandalone()||localStorage.ld_installed||(+localStorage.ld_pwa_skip||0)>Date.now()||liff.isInClient())return;
  if(!dip&&!isIOS())return;
  let el=$('#pwa');if(!el){el=document.createElement('div');el.id='pwa';document.body.appendChild(el)}
  el.innerHTML=`<div><b>ติดตั้ง LOCAL DRINK ลงเครื่อง</b><p>เปิดสั่งง่ายขึ้นจากหน้าจอโฮม ไม่ต้องเปิดลิงก์ใหม่ทุกครั้ง</p>`+
   (dip?`<button class=btn onclick="doInstall()">ติดตั้งเลย</button>`:`<p>กดปุ่มแชร์ <b>⎙</b> ที่แถบเบราว์เซอร์ แล้วเลือก <b>"เพิ่มไปยังหน้าจอโฮม"</b></p>`)+
   `<button class="btn ghost" onclick="skipInstall()">ไว้ทีหลัง</button></div>`;
  el.hidden=false}
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
init();
