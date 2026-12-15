/* ===== CONFIG (ใส่ค่าจริงก่อนใช้งาน) ===== */
const CFG={LIFF_ID:'2013203664-T6YI74D4',API:'https://script.google.com/macros/s/AKfycbyp4V70WDv3L7Z6tB3rc79TVqOzd7iP7cL1sfgXhnKeNYcIelhTsXGFY6FvNg53z_mg/exec'};
const S={tab:'shop',cats:[],prods:[],cat:'all',shop:{},cart:JSON.parse(localStorage.ld_cart||'[]'),me:null,tok:null,orders:[],pos:null};
const $=s=>document.querySelector(s),baht=n=>'฿'+Number(n).toLocaleString();
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2500)};
const save=()=>{localStorage.ld_cart=JSON.stringify(S.cart);const n=S.cart.reduce((a,i)=>a+i.qty,0);$('#badge').hidden=!n;$('#badge').textContent=n};
async function api(action,data={}){ // text/plain หลีกเลี่ยง CORS preflight ของ GAS
  const r=await fetch(CFG.API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action,idToken:S.tok,data})});
  const j=await r.json();if(!j.success)throw new Error(j.error||'เกิดข้อผิดพลาด');return j.data}
const openExt=()=>liff.openWindow({url:location.origin+location.pathname,external:true});
async function init(){
  try{await liff.init({liffId:CFG.LIFF_ID});
    if(liff.isInClient()&&!sessionStorage.ld_inapp){if(liff.getOS()!=='ios')openExt();
      $('#view').innerHTML=`<h1>LOCAL DRINK</h1><p>กดปุ่มด้านล่างเพื่อเปิดในเบราว์เซอร์</p><button class=btn onclick="openExt()">เปิดในเบราว์เซอร์</button><button class="btn ghost" onclick="sessionStorage.ld_inapp=1;location.reload()">ใช้งานต่อในแอป LINE</button>`;return}
    if(!liff.isLoggedIn()){liff.login();return}
    S.tok=liff.getIDToken();
    const [m,c,p]=await Promise.all([api('login',{}),api('categories'),api('products')]);
    S.me=m.customer;S.shop=m.shop;S.cats=c;S.prods=p;save();go('shop');setInterval(()=>S.tab==='orders'&&loadOrders(),20000)
  }catch(e){$('#view').innerHTML=`<h1>เข้าสู่ระบบไม่สำเร็จ</h1><p>${e.message}</p><button class=btn onclick="liff.login()">เข้าสู่ระบบด้วย LINE</button><button class="btn ghost" onclick="openExt()">เปิดในเบราว์เซอร์</button>`}}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
function go(t){S.tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));({shop,cart,orders:()=>{orders();loadOrders()},me})[t]()}
function shop(){const open=S.shop.IsOpen!=='FALSE';
  $('#view').innerHTML=`<h1>${S.shop.ShopName||'LOCAL DRINK'}</h1><span class=tag>${open?'เปิดรับออเดอร์':'ร้านปิด'}</span><p>${S.shop.Welcome||''}</p>
  <div class=chips>${[{CategoryID:'all',CategoryName:'ทั้งหมด'},...S.cats].map(c=>`<button class="chip ${S.cat===c.CategoryID?'on':''}" onclick="S.cat='${c.CategoryID}';shop()">${c.CategoryName}</button>`).join('')}</div>
  <div class=grid>${S.prods.filter(p=>S.cat==='all'||p.CategoryID===S.cat).map(p=>`<div class="card ${p.IsAvailable?'':'sold'}" onclick="${p.IsAvailable&&open?`detail('${p.ProductID}')`:`toast('${p.IsAvailable?'ร้านปิดอยู่':'สินค้าหมด'}')`}"><img src="${p.ImageURL}" loading=lazy alt=""><b>${p.Name}</b><div>${p.IsAvailable?baht(p.Price):'สินค้าหมด'}</div></div>`).join('')}</div>`}
function detail(id){const p=S.prods.find(x=>x.ProductID===id),o=p.Options||{sizes:[{n:'M',add:0},{n:'L',add:10}],toppings:[{n:'ไข่มุก',add:10}]};
  const sw=['ไม่หวาน','หวาน 25%','หวาน 50%','หวาน 75%','หวาน 100%'],ice=['ไม่ใส่น้ำแข็ง','น้ำแข็งน้อย','น้ำแข็งปกติ'];
  sheet(`<h2>${p.Name}</h2><p>${p.Description||''}</p>
  <select id=sz>${o.sizes.map(s=>`<option value="${s.n}|${s.add}">${s.n} (+${s.add})</option>`).join('')}</select>
  <select id=sw>${sw.map(s=>`<option ${s==='หวาน 50%'?'selected':''}>${s}</option>`).join('')}</select>
  <select id=ic>${ice.map(s=>`<option ${s==='น้ำแข็งปกติ'?'selected':''}>${s}</option>`).join('')}</select>
  ${(o.toppings||[]).map((t,i)=>`<label class=row><span><input type=checkbox class=tp value="${t.n}|${t.add}" style="width:auto"> ${t.n} (+${t.add})</span></label>`).join('')}
  <textarea id=nt placeholder="หมายเหตุเพิ่มเติม"></textarea><input id=q type=number min=1 value=1>
  <button class=btn onclick="addCart('${id}')">เพิ่มลงตะกร้า</button>`)}
function addCart(id){const p=S.prods.find(x=>x.ProductID===id),[sn,sa]=$('#sz').value.split('|'),tps=[...document.querySelectorAll('.tp:checked')].map(c=>c.value.split('|'));
  S.cart.push({pid:id,name:p.Name,qty:Math.max(1,+$('#q').value|0),opt:{size:sn,sweet:$('#sw').value,ice:$('#ic').value,toppings:tps.map(t=>t[0])},note:$('#nt').value,unit:+p.Price+ +sa+tps.reduce((a,t)=>a+ +t[1],0)});
  save();closeSheet();toast('เพิ่มลงตะกร้าแล้ว')}
const total=()=>S.cart.reduce((a,i)=>a+i.unit*i.qty,0);
function cart(){$('#view').innerHTML=`<h1>ตะกร้า</h1>`+(S.cart.length?S.cart.map((i,x)=>`<div class=card style="margin:8px 0"><b>${i.name}</b> <small>${i.opt.size}, ${i.opt.sweet}, ${i.opt.ice} ${i.opt.toppings.join(',')}</small>
  <div class=row><span><button class=chip onclick="qty(${x},-1)">−</button> ${i.qty} <button class=chip onclick="qty(${x},1)">+</button></span><b>${baht(i.unit*i.qty)}</b></div></div>`).join('')+`<div class=row><b>รวม</b><b>${baht(total())}</b></div><button class=btn onclick="checkout()">ดำเนินการสั่งซื้อ</button>`:'<p>ตะกร้าว่าง เลือกเมนูที่หน้าร้านได้เลย</p>')}
function qty(x,d){S.cart[x].qty+=d;if(S.cart[x].qty<1)S.cart.splice(x,1);save();cart()}
let map,mk;
function checkout(){const c=S.me||{};S.pos=null;
  sheet(`<h2>จัดส่งที่ไหน</h2><div id=map></div><button class="btn ghost" onclick="gps()">ใช้ตำแหน่งปัจจุบัน</button><p id=co>ยังไม่ได้ปักหมุด</p>
  <input id=ph placeholder="เบอร์โทร" value="${c.Phone||''}"><input id=ad placeholder="บ้านเลขที่ / รายละเอียดที่อยู่" value="${c.Address||''}"><input id=lm placeholder="จุดสังเกต" value="${c.Landmark||''}">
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
    sheet(`<h2>สั่งซื้อสำเร็จ</h2><p>เลขที่ ${o.OrderID}<br>ยอดสุทธิ ${baht(o.Total)} (ค่าส่ง ${baht(o.DeliveryFee)}, ระยะประมาณ ${o.DistanceKm} กม. แบบเส้นตรง)</p>${o.PaymentMethod==='PROMPTPAY'?`<p>PromptPay: ${o.PromptPayId}<br><b>โอน ${baht(o.Total)}</b> (ตรวจชื่อบัญชีก่อนโอน)</p><button class=btn onclick="api('notifyPaid',{orderId:'${o.OrderID}'}).then(()=>toast('แจ้งโอนแล้ว'))">แจ้งว่าโอนเงินแล้ว</button>`:''}<button class=btn onclick="closeSheet();go('orders')">ดูคำสั่งซื้อ</button>`)
  }catch(e){toast(e.message);b.disabled=false}}
function orders(){$('#view').innerHTML=`<h1>คำสั่งซื้อ</h1><div id=ol>กำลังโหลด…</div>`}
async function loadOrders(){try{S.orders=await api('orders');const el=$('#ol');if(el)el.innerHTML=S.orders.map(o=>`<div class=card style="margin:8px 0"><b>${o.OrderID}</b> <span class=tag>${o.OrderStatus}</span><div class=row><span>${new Date(o.CreatedAt).toLocaleString('th-TH')}<br>${o.PaymentMethod} · ${o.PaymentStatus}</span><b>${baht(o.Total)}</b></div></div>`).join('')||'ยังไม่มีคำสั่งซื้อ'}catch(e){toast(e.message)}}
function me(){const c=S.me||{};$('#view').innerHTML=`<h1>ฉัน</h1><div class=row><img src="${c.PictureURL||''}" width=64 height=64 style="border-radius:50%" alt=""><b>${c.DisplayName||''}</b></div>
  <input id=p1 placeholder="เบอร์โทร" value="${c.Phone||''}"><input id=p2 placeholder="ที่อยู่" value="${c.Address||''}"><input id=p3 placeholder="จุดสังเกต" value="${c.Landmark||''}">
  <button class=btn onclick="saveMe()">บันทึก</button><button class="btn ghost" onclick="liff.logout();location.reload()">ออกจากระบบ</button>`}
async function saveMe(){S.me=await api('saveCustomer',{phone:$('#p1').value,address:$('#p2').value,landmark:$('#p3').value});toast('บันทึกแล้ว')}
function sheet(h){const s=$('#sheet');s.innerHTML=`<div>${h}<button class="btn ghost" onclick="closeSheet()">ปิด</button></div>`;s.hidden=false}
function closeSheet(){$('#sheet').hidden=true;if(map){map.remove();map=mk=null}}
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
init();
window.onerror=(m,u,l)=>{$('#view').insertAdjacentHTML('afterbegin',`<p style="color:#b00">ข้อผิดพลาด: ${m} (บรรทัด ${l})</p>`)};
window.onunhandledrejection=e=>toast(e.reason&&e.reason.message||'เกิดข้อผิดพลาด');
