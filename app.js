// Simple frontend app.js with requested behavior

const ADMIN_INVITE_CODE = 'cdcfib123'; // set your custom admin code here
const STRIPE_PUBLISHABLE_KEY = 'pk_test_REPLACE_ME';
const SERVER_URL = 'http://localhost:4242';

function readJSON(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')||d}catch(e){return d}}
function writeJSON(k,v){localStorage.setItem(k,JSON.stringify(v))}

let products = readJSON('rept_products', [
  {id:'p1',name:'Ball Python - Pastel',category:'Snakes',price:350,image:'https://images.unsplash.com/photo-1601758123927-4c6f3b6f3fbb?auto=format&fit=crop&w=800&q=60'},
  {id:'p2',name:'Crested Gecko - Harlequin',category:'Geckos',price:90,image:'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=800&q=60'},
  {id:'p3',name:'Leopard Gecko',category:'Lizards',price:75,image:'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=800&q=60'},
  {id:'p4',name:'Red-Eared Slider',category:'Turtles',price:120,image:'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=60'}
])
writeJSON('rept_products',products)
let users = readJSON('rept_users',[])
let currentUser = readJSON('rept_current',null)
let cart = readJSON('rept_cart',{})

// DOM refs
const qs = id=>document.getElementById(id)
const productGrid = qs('productGrid'), categoryFilter = qs('categoryFilter'), sideCategory = qs('sideCategory'), searchInput = qs('searchInput'), priceRange = qs('priceRange'), priceValue = qs('priceValue'), sidePrice = qs('sidePrice'), sidePriceVal = qs('sidePriceVal'), resetFilters = qs('resetFilters')
const cartBtn = qs('cartBtn'), cartPanel = qs('cartPanel'), cartItems = qs('cartItems'), cartCount = qs('cartCount'), cartTotal = qs('cartTotal')
const closeCart = qs('closeCart'), cartBack = qs('cartBack'), checkoutBtn = qs('checkoutBtn'), clearCart = qs('clearCart')
const loginBtn = qs('loginBtn'), adminBtn = qs('adminBtn'), authModal = qs('authModal'), authForm = qs('authForm'), authTitle = qs('authTitle'), authSubmit = qs('authSubmit'), switchAuth = qs('switchAuth'), closeAuth = qs('closeAuth'), adminPanel = qs('adminPanel'), addProductForm = qs('addProductForm'), adminProducts = qs('adminProducts')
const paymentArea = qs('paymentArea'), payWithCardBtn = qs('payWithCardBtn'), payWithPaypalBtn = qs('payWithPaypalBtn'), stripeCheckout = qs('stripeCheckout'), stripePayBtn = qs('stripePayBtn'), paypalContainer = qs('paypal-button-container')

// auth UI
function renderAuthUI(){
  if(currentUser){ loginBtn.classList.add('hidden'); adminBtn.classList.toggle('hidden', !currentUser.isAdmin) }
  else { loginBtn.classList.remove('hidden'); adminBtn.classList.add('hidden') }
}
renderAuthUI()

// products UI
function populateCategories(){
  const cats = ['All',...new Set(products.map(p=>p.category))]
  categoryFilter.innerHTML = cats.map(c=>`<option value="${c}">${c}</option>`).join('')
  sideCategory.innerHTML = categoryFilter.innerHTML
}
populateCategories()

function renderProducts(){
  const q = (searchInput.value||'').toLowerCase(), cat = categoryFilter.value||'All', maxp = Number(priceRange.value||1000)
  productGrid.innerHTML = ''
  const list = products.filter(p=> (cat==='All'||p.category===cat) && p.price<=maxp && (!q||p.name.toLowerCase().includes(q)))
  if(list.length===0){ productGrid.innerHTML='<div class="card">No products.</div>'; return }
  list.forEach(p=>{
    const card = document.createElement('div'); card.className='productCard'
    card.innerHTML = `<img src="${p.image}"/><div class="productInfo"><h4>${p.name}</h4><div class="meta">${p.category}</div><div class="actions"><div class="price">$${p.price}</div><div><button class="btn" onclick="viewDetails('${p.id}')">View</button><button class="btn primary" onclick="addToCart('${p.id}')">Add</button></div></div></div>`
    productGrid.appendChild(card)
  })
}
renderProducts()

window.viewDetails = function(id){ const p = products.find(x=>x.id===id); if(!p) return; alert(p.name + '\n$' + p.price) }

// admin functions
function renderAdminProducts(){ adminProducts.innerHTML = products.map(p=>`<div style="padding:8px;border-bottom:1px solid #eef2e8"><strong>${p.name}</strong><div class="muted">$${p.price} • ${p.category}</div><div style="margin-top:6px"><button class="btn" onclick="deleteProduct('${p.id}')">Delete</button></div></div>`).join('') }
window.deleteProduct = function(id){ if(!currentUser||!currentUser.isAdmin){ alert('Admin only'); return } if(!confirm('Delete?')) return; products = products.filter(p=>p.id!==id); writeJSON('rept_products',products); renderProducts(); renderAdminProducts(); populateCategories() }
addProductForm.addEventListener('submit', function(e){ e.preventDefault(); if(!currentUser||!currentUser.isAdmin){ alert('Admin only'); return } const name=qs('pName').value.trim(), cat=qs('pCategory').value.trim(), price=Number(qs('pPrice').value), img=qs('pImage').value.trim(); if(!name||!cat||!price){ alert('Fill fields'); return } const id='p'+Date.now(); products.unshift({id,name,category:cat,price,image:img}); writeJSON('rept_products',products); addProductForm.reset(); renderProducts(); renderAdminProducts(); populateCategories() })

adminBtn.addEventListener('click', function(){ if(!currentUser||!currentUser.isAdmin){ alert('Login as admin'); return } adminPanel.classList.remove('hidden') })
qs('closeAdmin').addEventListener('click', ()=>adminPanel.classList.add('hidden'))

// auth modal behavior
let signupMode = false
switchAuth.addEventListener('click', ()=>{ signupMode = !signupMode; authTitle.textContent = signupMode?'Sign up':'Login'; authSubmit.textContent = signupMode?'Sign up':'Login'; switchAuth.textContent = signupMode?'Switch to Login':'Switch to Sign up' })
loginBtn.addEventListener('click', ()=>{ authModal.classList.remove('hidden') })
closeAuth.addEventListener('click', ()=>{ authModal.classList.add('hidden'); authForm.reset(); qs('authMsg').textContent='' })

authForm.addEventListener('submit', function(e){
  e.preventDefault()
  const user = qs('username').value.trim(), pass = qs('password').value.trim(), code = qs('adminCode').value.trim()
  const msg = qs('authMsg')
  if(!user||!pass){ msg.textContent='Enter fields'; return }
  if(signupMode){
    if(users.find(u=>u.username===user)){ msg.textContent='User exists'; return }
    const isAdmin = (code && code===ADMIN_INVITE_CODE)
    users.push({username:user,password:pass,isAdmin:isAdmin}); writeJSON('rept_users',users)
    currentUser = {username:user,isAdmin:isAdmin}; writeJSON('rept_current',currentUser); renderAuthUI(); renderAdminProducts(); authModal.classList.add('hidden'); authForm.reset()
  } else {
    const found = users.find(u=>u.username===user && u.password===pass)
    if(!found){ msg.textContent='Invalid'; return }
    currentUser = {username:found.username,isAdmin:found.isAdmin}; writeJSON('rept_current',currentUser); renderAuthUI(); renderAdminProducts(); authModal.classList.add('hidden'); authForm.reset()
  }
})

// logout helper (not exposed UI but useful)
window.logout = function(){ currentUser = null; writeJSON('rept_current',null); renderAuthUI() }

// cart functions
function saveCart(){ writeJSON('rept_cart',cart) }
function updateCartUI(){ const entries = Object.entries(cart); cartCount.textContent = entries.reduce((s,[id,q])=>s+Number(q),0); cartItems.innerHTML = entries.length===0?'<div class="muted">Cart is empty</div>':entries.map(([id,q])=>{ const p=products.find(x=>x.id===id); return `<div class="cart-item"><img src="${p.image}"/><div style="flex:1"><strong>${p.name}</strong><br/>$${p.price} x ${q}</div><div class="cart-controls"><button class="btn" onclick="changeQty('${id}',1)">+</button><button class="btn" onclick="changeQty('${id}',-1)">-</button></div></div>` }).join(''); const total = entries.reduce((s,[id,q])=>{ const p=products.find(x=>x.id===id); return s + (p? p.price*Number(q):0) },0); cartTotal.textContent = total.toFixed(2); saveCart() }
window.addToCart = function(id){ cart[id]=(cart[id]||0)+1; updateCartUI() }
window.changeQty = function(id,delta){ if(!cart[id]) return; cart[id]=cart[id]+delta; if(cart[id]<=0) delete cart[id]; updateCartUI() }
updateCartUI()

cartBtn.addEventListener('click', ()=>{ cartPanel.classList.remove('hidden') })
closeCart.addEventListener('click', ()=>{ cartPanel.classList.add('hidden') })
cartBack.addEventListener('click', ()=>{ cartPanel.classList.add('hidden') })
clearCart.addEventListener('click', ()=>{ cart={}; updateCartUI() })

// checkout & payments UI
checkoutBtn.addEventListener('click', ()=>{ paymentArea.classList.remove('hidden'); paypalContainer.style.display='none'; stripeCheckout.classList.add('hidden') })
payWithCardBtn.addEventListener('click', ()=>{ stripeCheckout.classList.remove('hidden'); paypalContainer.style.display='none'; initStripe() })
payWithPaypalBtn.addEventListener('click', ()=>{ paypalContainer.style.display='block'; stripeCheckout.classList.add('hidden'); renderPayPalButtons() })

let stripe, elements, card
function initStripe(){ if(stripe) return; if(STRIPE_PUBLISHABLE_KEY.includes('REPLACE_ME')){ console.warn('Set STRIPE_PUBLISHABLE_KEY'); return } stripe = Stripe(STRIPE_PUBLISHABLE_KEY); elements = stripe.elements(); card = elements.create('card'); card.mount('#card-element') }
if(stripePayBtn) stripePayBtn.addEventListener('click', async ()=>{ if(!card) initStripe(); const total = Object.entries(cart).reduce((s,[id,q])=>{ const p=products.find(x=>x.id===id); return s + (p? p.price*Number(q):0) },0); try{ const resp = await fetch(SERVER_URL + '/api/stripe/create-payment-intent', {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify({amount: total, currency:'usd'})}); const data = await resp.json(); if(data.error) return alert(data.error); const clientSecret = data.clientSecret; const res = await stripe.confirmCardPayment(clientSecret, {payment_method:{card}}); if(res.error) return alert('Payment failed: '+res.error.message); alert('Payment succeeded'); cart={}; updateCartUI(); paymentArea.classList.add('hidden') }catch(e){ console.error(e); alert('Payment error') } })

let paypalRendered=false
function renderPayPalButtons(){ if(typeof paypal==='undefined') return; if(paypalRendered) return; paypal.Buttons({ createOrder: async function(){ const total = Object.entries(cart).reduce((s,[id,q])=>{ const p=products.find(x=>x.id===id); return s + (p? p.price*Number(q):0) },0); const resp = await fetch(SERVER_URL + '/api/paypal/create-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount: total,currency:'USD'})}); const json = await resp.json(); if(json.error) throw new Error(json.error); return json.orderID }, onApprove: async function(data){ const resp = await fetch(SERVER_URL + '/api/paypal/capture-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderID:data.orderID})}); const json = await resp.json(); if(json.error) { alert('Capture failed'); return } alert('PayPal payment completed'); cart={}; updateCartUI(); paymentArea.classList.add('hidden') }, onError: function(err){ console.error(err); alert('PayPal error') } }).render('#paypal-button-container'); paypalRendered=true }

// wire controls
searchInput.addEventListener('input', renderProducts)
categoryFilter.addEventListener('change', ()=>{ sideCategory.value = categoryFilter.value; renderProducts() })
sideCategory.addEventListener('change', ()=>{ categoryFilter.value = sideCategory.value; renderProducts() })
priceRange.addEventListener('input', (e)=>{ priceValue.textContent='$'+e.target.value; sidePrice.value=e.target.value; sidePriceVal.textContent='$'+e.target.value; renderProducts() })
sidePrice.addEventListener('input', (e)=>{ sidePriceVal.textContent='$'+e.target.value; priceRange.value=e.target.value; priceValue.textContent='$'+e.target.value; renderProducts() })
resetFilters.addEventListener('click', ()=>{ searchInput.value=''; categoryFilter.value='All'; sideCategory.value='All'; priceRange.value=1000; sidePrice.value=1000; priceValue.textContent='$1000'; sidePriceVal.textContent='$1000'; renderProducts() })

// persist on unload
window.addEventListener('beforeunload', ()=>{ writeJSON('rept_products',products); writeJSON('rept_users',users); writeJSON('rept_cart',cart); writeJSON('rept_current',currentUser) })

// animation keyframe
const style = document.createElement('style'); style.textContent='@keyframes pop{0%{opacity:0;transform:translateY(6px) scale(.98)}100%{opacity:1;transform:translateY(0) scale(1)}}'; document.head.appendChild(style)
