/* Talla storefront. No dependencies. Stock, orders and tracking come from the Talla back office (API below).
   If API is empty, everything a shopper does is kept in this browser only, as before. */
(() => {
const D = document, H = D.documentElement, ar = H.lang === 'ar', L = ar ? 'ar' : 'en', B = H.dataset.base, P = H.dataset.lp, page = D.body.dataset.page;
/* ---- back office: live stock, orders, payment and tracking */
const API = 'https://talla-backoffice-production.up.railway.app';
const bo = (path, body) => fetch(API + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async r => { if (r.status >= 500) throw Error('down'); return { ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) }; });
let live = false, paused = false;
const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)], t = (en, a) => ar ? a : en, F = (o, k) => o[k + '_' + L];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aed = n => { const s = (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); return ar ? s + ' درهم' : 'AED ' + s; };
const mem = {}, st = { get(k, d) { try { return JSON.parse(localStorage.getItem('talla.' + k)) ?? d; } catch { return mem[k] ?? d; } }, set(k, v) { mem[k] = v; try { localStorage.setItem('talla.' + k, JSON.stringify(v)); } catch { } } };
const once = f => { let p; return () => p ||= f(); }, load = f => once(() => fetch(B + f).then(r => { if (!r.ok) throw Error(f); return r.json(); }));
const data = window.tallaData = once(async () => { const d = await fetch(B + 'products.json').then(r => r.json()); if (!API) return d; try { const s = await bo('/api/stock?all=1'); if (!s.ok) throw 0; const q = {}; s.j.items.forEach(i => q[i.sku] = i.available); d.products.forEach(p => p.stock.forEach(v => { if (v.sku in q) v.qty = q[v.sku]; })); live = true; } catch { paused = true; } pauseNote(); return d; });
const policy = load('policies.json'), demos = load('demo-orders.json');
const PAUSED = () => t('Ordering is paused for a few minutes. You can keep browsing, and the chat can take your number for a call back.', 'الطلب متوقف لبضع دقائق. يمكنك متابعة التصفح، ويمكن للمحادثة أخذ رقمك لنعاود الاتصال بك.');
function pauseNote() { if (!paused || $('[data-paused]')) return; const n = D.createElement('p'); n.className = 'alert'; n.dataset.paused = ''; n.setAttribute('role', 'status'); n.style.cssText = 'margin:0;border-radius:0;text-align:center'; n.textContent = PAUSED(); D.body.prepend(n); $$('[data-place]').forEach(b => b.disabled = true); }
const ic = n => ({ x: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>' }[n]);
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const r2 = n => Math.round(n * 100) / 100, count = n => ar ? (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجان' : `${n} ${n % 100 > 2 && n % 100 < 11 ? 'منتجات' : 'منتجا'}`) : `${n} ${n === 1 ? 'product' : 'products'}`;

/* ---- dates in UAE time (UTC+4, no daylight saving) */
const DAY = 864e5, uae = (ms = Date.now()) => new Date(ms + 144e5), dn = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const fmt = d => new Intl.DateTimeFormat(ar ? 'ar-AE-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d);
const works = (pol, d) => pol.delivery.delivery_days.includes(dn[d.getUTCDay()]), hhmm = s => { const [h, m] = s.split(':'); return h * 60 + +m; }, mins = d => d.getUTCHours() * 60 + d.getUTCMinutes();
const addDays = (pol, d, n) => { d = new Date(d); while (n > 0) { d = new Date(+d + DAY); if (works(pol, d)) n--; } return d; };
function eta(pol, em, from = uae()) { let pack = new Date(from); if (!works(pol, pack) || mins(from) >= hhmm(pol.delivery.order_cutoff_time)) pack = addDays(pol, pack, 1); return { pack, min: addDays(pol, pack, em.min_days), max: addDays(pol, pack, em.max_days) }; }
const sameDayOk = (pol, em) => { const n = uae(), s = pol.delivery.same_day; return s.emirates.includes(em) && works(pol, n) && mins(n) < hhmm(s.order_before); };
const emi = pol => pol.delivery.emirates.find(e => e.id === st.get('emirate', 'dubai')) || pol.delivery.emirates[0];
async function drawEta() {
  const sel = $$('[data-emirate]'), out = $$('[data-eta]'); if (!out.length) return; const pol = await policy(), e = emi(pol), x = eta(pol, e); sel.forEach(s => s.value = e.id);
  const w = +x.min === +x.max ? fmt(x.min) : t(`${fmt(x.min)} to ${fmt(x.max)}`, `${fmt(x.min)} إلى ${fmt(x.max)}`);
  out.forEach(o => { if (o.dataset.eta === 'short') { const sh = new Intl.DateTimeFormat(ar ? 'ar-AE-u-nu-latn' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(x.max); o.textContent = t(`${F(e, 'name')} by ${sh}`, `${F(e, 'name')}: ${sh}`); } else o.textContent = t(`Order now, arrives ${w}.`, `اطلبي الآن ويصل ${w}.`); });
}
D.addEventListener('change', e => { if (e.target.matches('[data-emirate]')) { st.set('emirate', e.target.value); drawEta(); D.dispatchEvent(new Event('talla:emirate')); } });

/* ---- catalogue and stock */
const sold = () => st.get('sold', {}), left = v => live ? Math.max(0, v.qty) : Math.max(0, v.qty - (sold()[v.sku] || 0));
const find = (d, sku) => { for (const p of d.products) { const v = p.stock.find(s => s.sku === sku); if (v) return { p, v, z: p.sizes.find(s => s.id === v.size), c: p.colours.find(c => c.id === v.colour) }; } };
const unit = z => z.sale_price || z.price_aed, vname = x => [x.c && F(x.c, 'name'), F(x.z, 'label')].filter(Boolean).join(t(', ', '، ')), pic = x => B + (x.c ? x.c.image : x.p.images[0].url).replace('.webp', '-s.webp');

/* ---- bag */
const cart = () => st.get('cart', []), setCart = c => { st.set('cart', c.filter(l => l.qty > 0)); badge(); D.dispatchEvent(new Event('talla:cart')); };
const badge = () => { const n = cart().reduce((a, l) => a + l.qty, 0), b = $('[data-count]'); if (b) { b.textContent = n; b.hidden = !n; } };
async function add(sku, qty = 1) {
  const d = await data(), x = find(d, sku), c = cart(), l = c.find(i => i.sku === sku), have = l ? l.qty : 0, max = left(x.v);
  if (have + qty > max) { toast(max <= have ? t('You already have all we have left.', 'لديك كل الكمية المتوفرة.') : t(`Only ${max} left, so we added ${max - have}.`, `بقي ${max} فقط، فأضفنا ${max - have}.`)); qty = max - have; if (qty <= 0) return openBag(); }
  l ? l.qty += qty : c.push({ sku, qty }); setCart(c); openBag();
}
function totals(d, pol, o = {}) {
  const lines = cart().map(l => ({ ...find(d, l.sku), qty: l.qty })).filter(l => l.p), sub = lines.reduce((a, l) => a + unit(l.z) * l.qty, 0), R = { lines, sub, disc: 0, msg: '', ok: false };
  const code = st.get('code', ''); let freeShip = false;
  if (code) {
    const c = pol.discount_codes.find(k => k.code === code), elig = c && c.excludes_sale_items ? lines.filter(l => !l.z.sale_price).reduce((a, l) => a + unit(l.z) * l.qty, 0) : sub;
    if (!c) R.msg = t(`${code} is not a code we know. Check the spelling.`, `الرمز ${code} غير معروف. تأكدي من كتابته.`);
    else if (c.expires && uae().toISOString().slice(0, 10) > c.expires) R.msg = t(`${code} has expired.`, `انتهت صلاحية الرمز ${code}.`);
    else if (sub < c.min_order_aed) R.msg = t(`${code} needs an order of ${aed(c.min_order_aed)}. Add ${aed(c.min_order_aed - sub)} more.`, `يتطلب الرمز ${code} طلبا بقيمة ${aed(c.min_order_aed)}. أضيفي ${aed(c.min_order_aed - sub)}.`);
    else if (c.type !== 'free_delivery' && !elig) R.msg = t(`${code} does not work on sale items.`, `الرمز ${code} لا يشمل المنتجات المخفضة.`);
    else { R.ok = true; R.msg = F(c, 'text'); if (c.type === 'percent') R.disc = r2(elig * c.value / 100); else if (c.type === 'fixed') R.disc = Math.min(c.value, sub); else freeShip = true; }
    R.code = c && c.code; R.elig = c && c.excludes_sale_items ? 'full' : 'all';
  }
  const em = emi(pol), after = sub - R.disc, thr = pol.delivery.free_delivery_threshold_aed;
  R.toFree = Math.max(0, r2(thr - after)); R.ship = !lines.length ? 0 : o.ship === 'same_day' ? pol.delivery.same_day.fee_aed : (after >= thr || freeShip) ? 0 : em.fee_aed; R.freeShip = freeShip;
  R.wrap = o.wrap ? pol.gift_wrap.fee_aed : 0; R.fee = o.pay === 'cod' ? pol.payment.methods.find(m => m.id === 'cod').fee_aed : 0;
  R.total = r2(after + R.ship + R.wrap + R.fee); R.vat = r2(R.total * pol.vat.rate_percent / (100 + pol.vat.rate_percent)); R.em = em; return R;
}
const lineHtml = (l, edit = true) => `<li class="line"><img src="${pic(l)}" width="360" height="450" alt=""><a href="${P}product/${l.p.slug}.html${l.c ? '?shade=' + l.c.id : ''}">${esc(F(l.p, 'name'))}</a><span>${aed(unit(l.z) * l.qty)}</span><p class="v">${esc(vname(l))}${edit ? '' : t(', quantity ', '، الكمية ') + l.qty}${edit && l.p.returnable === 'no' ? '<br>' + t('Non-returnable', 'غير قابل للإرجاع') : ''}</p>${edit ? `<div class="r"><div class="qty"><button type="button" data-ch="${l.v.sku}" data-d="-1" aria-label="${t('One less', 'أقل')}">-</button><input value="${l.qty}" inputmode="numeric" data-set="${l.v.sku}" aria-label="${t('Quantity of ', 'كمية ')}${esc(F(l.p, 'name'))}"><button type="button" data-ch="${l.v.sku}" data-d="1" aria-label="${t('One more', 'أكثر')}" ${l.qty >= left(l.v) ? 'disabled' : ''}>+</button></div><button type="button" class="lk" data-rm="${l.v.sku}">${t('Remove', 'إزالة')}</button></div>` : ''}</li>`;
const row = (a, b, c = '') => `<div class="${c}"><dt>${a}</dt><dd>${b}</dd></div>`;
const totHtml = (T, full) => `<dl class="tot">${row(t('Items', 'المنتجات'), aed(T.sub))}${T.disc ? row(t('Discount ', 'الخصم ') + `<bdi>${T.code}</bdi>`, '-' + aed(T.disc)) : ''}${row(t('Delivery to ', 'التوصيل إلى ') + F(T.em, 'name'), T.ship ? aed(T.ship) : t('Free', 'مجاني'))}${T.wrap ? row(t('Gift wrap', 'تغليف الهدية'), aed(T.wrap)) : ''}${T.fee ? row(t('Cash fee', 'رسوم الدفع النقدي'), aed(T.fee)) : ''}${row(t('Total', 'المجموع'), aed(T.total), 'g')}<div><small>${t(`Includes ${aed(T.vat)} VAT`, `يشمل ${aed(T.vat)} ضريبة القيمة المضافة`)}</small></div></dl>`;
const codeHtml = T => `<form class="code" data-code><input name="code" dir="ltr" value="${T.ok ? T.code : ''}" placeholder="${t('Discount code', 'رمز الخصم')}" aria-label="${t('Discount code', 'رمز الخصم')}"><button class="btn ghost">${t('Apply', 'تطبيق')}</button></form>${T.msg ? `<p class="${T.ok ? 'ok' : 'err'}">${esc(T.msg)}${T.ok ? ` <button type="button" class="lk" data-uncode>${t('Remove', 'إزالة')}</button>` : ''}</p>` : ''}`;
const progHtml = (T, pol) => `<div class="prog">${T.toFree && !T.freeShip ? t(`Add ${aed(T.toFree)} for free delivery.`, `أضيفي ${aed(T.toFree)} لتوصيل مجاني.`) : t('You have free standard delivery.', 'حصلت على توصيل عادي مجاني.')}<div><i style="width:${T.freeShip ? 100 : Math.min(100, 100 - T.toFree / pol.delivery.free_delivery_threshold_aed * 100)}%"></i></div></div>`;
const empty = `<div class="none"><h2>${t('Your bag is empty.', 'سلتك فارغة.')}</h2><p>${t('A good lipstick is a fine place to start.', 'أحمر شفاه جميل بداية موفقة.')}</p><a class="btn" href="${P}lips.html">${t('Shop lips', 'تسوقي الشفاه')}</a></div>`;
async function drawBag() { const [d, pol] = await Promise.all([data(), policy()]), T = totals(d, pol); $('#bag').innerHTML = `<div class="bagin"><button class="ib x" type="button" data-close aria-label="${t('Close', 'إغلاق')}">${ic('x')}</button><h2>${t('Your bag', 'سلتك')}</h2>${T.lines.length ? progHtml(T, pol) + `<ul>${T.lines.map(l => lineHtml(l)).join('')}</ul><div class="foot2"><dl class="tot" style="margin:0">${row(t('Items', 'المنتجات'), aed(T.sub), 'g')}</dl><a class="btn" href="${P}checkout.html">${t('Check out', 'إتمام الطلب')}</a><a class="btn ghost" href="${P}cart.html">${t('View bag and add a code', 'عرض السلة وإضافة رمز')}</a></div>` : empty}</div>`; }
async function openBag() { await drawBag(); const b = $('#bag'); if (page === 'cart') return toast(t('Added to bag', 'أضيف إلى السلة')); if (!b.open) b.showModal(); }
async function drawCart() { const el = $('[data-cart]'); if (!el) return; const [d, pol] = await Promise.all([data(), policy()]), T = totals(d, pol); el.innerHTML = T.lines.length ? `<div>${progHtml(T, pol)}<ul>${T.lines.map(l => lineHtml(l)).join('')}</ul></div><aside class="sum"><h2>${t('Summary', 'الملخص')}</h2>${codeHtml(T)}${totHtml(T)}<a class="btn big-b" href="checkout.html">${t('Check out', 'إتمام الطلب')}</a></aside>` : empty; }
D.addEventListener('talla:cart', () => { drawCart(); if ($('#bag').open) drawBag(); drawSum(); }); D.addEventListener('talla:emirate', () => { drawCart(); drawSum(); });
async function setQty(sku, n) { const d = await data(), m = left(find(d, sku).v), c = cart(), l = c.find(i => i.sku === sku); if (n > m) toast(t(`Only ${m} left.`, `بقي ${m} فقط.`)); l.qty = Math.max(0, Math.min(m, n || 0)); setCart(c); }
D.addEventListener('click', async e => {
  const b = e.target.closest('button,a'); if (!b) return; const x = b.dataset;
  if (x.ch) setQty(x.ch, (cart().find(l => l.sku === x.ch)?.qty || 0) + +x.d);
  else if (x.rm) setCart(cart().filter(l => l.sku !== x.rm));
  else if ('uncode' in x) { st.set('code', ''); D.dispatchEvent(new Event('talla:cart')); }
  else if ('bag' in x && page !== 'cart' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openBag(); }
  else if (x.open) { const g = $('#' + x.open); g.open || g.showModal(); }
  else if ('close' in x) b.closest('dialog').close();
  else if (x.save) { let s = st.get('saved', []); const on = s.includes(x.save); s = on ? s.filter(i => i !== x.save) : [...s, x.save]; st.set('saved', s); marks(); toast(on ? t('Removed from saved', 'أزيل من المحفوظات') : t('Saved', 'تم الحفظ')); if (page === 'saved') drawSaved(); }
  else if ('lang' in x) { b.href = b.href.split(/[?#]/)[0] + location.search + location.hash; }
  else if ('wipe' in x) { try { Object.keys(localStorage).filter(k => k.startsWith('talla.')).forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem('talla.draft'); } catch { } badge(); toast(t('Deleted', 'تم الحذف')); }
});
D.addEventListener('change', e => { if (e.target.dataset.set) setQty(e.target.dataset.set, parseInt(e.target.value)); });
D.addEventListener('submit', e => { if (e.target.matches('[data-code]')) { e.preventDefault(); st.set('code', e.target.code.value.trim().toUpperCase()); D.dispatchEvent(new Event('talla:cart')); } });
$$('dialog').forEach(g => g.addEventListener('click', e => { if (e.target === g) { const r = g.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) g.close(); } }));
const marks = () => { const s = st.get('saved', []); $$('[data-save]').forEach(b => b.setAttribute('aria-pressed', s.includes(b.dataset.save))); };

/* ---- cards drawn in the browser (search, saved) */
const card = (p, d) => { const c = d.categories.find(c => c.id === p.category), z = p.sizes[0], q = p.stock.reduce((a, v) => a + left(v), 0), many = p.sizes.length > 1; return `<li class="card ${q ? '' : 'is-out'}" style="--c:${c.colour}"><a href="${P}product/${p.slug}.html"><span class="ph"><img src="${B}${p.images[0].url.replace('.webp', '-s.webp')}" width="360" height="450" loading="lazy" alt="${esc(F(p, 'name'))}">${q ? p.sale_price ? `<span class="badge sale">${Math.round(100 - 100 * p.sale_price / p.price_aed)}% ${t('off', 'خصم')}</span>` : '' : `<span class="badge out">${t('Sold out', 'نفد')}</span>`}</span><span class="nm">${esc(F(p, 'name'))}</span><span class="pr">${z.sale_price ? `<span class="now sale">${many ? t('From ', 'من ') : ''}${aed(z.sale_price)}</span> <s>${aed(z.price_aed)}</s>` : (many ? t('From ', 'من ') : '') + aed(z.price_aed)}</span>${p.colours.length > 1 ? `<span class="dots">${p.colours.slice(0, 6).map(x => `<i style="background:${x.hex}"></i>`).join('')}</span>` : `<span class="sub">${esc(F(z, 'label'))}</span>`}</a><button class="save" type="button" data-save="${p.id}" aria-label="${t('Save', 'حفظ')} ${esc(F(p, 'name'))}"><svg class="ic" viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.500 3.500 9.200A4.700 4.700 0 0 1 12 6.500a4.700 4.700 0 0 1 8.500 2.700C20.500 15.500 12 20.500 12 20.500Z"/></svg></button></li>`; };
async function drawSaved() { const d = await data(), s = st.get('saved', []), ps = d.products.filter(p => s.includes(p.id)); $('[data-savedlist]').innerHTML = ps.map(p => card(p, d)).join(''); $('.none').hidden = !!ps.length; marks(); }

/* ---- pages */
const init = {
  home() {
    const h = $('[data-hero]'), set = k => { h.dataset.t = k; $('.scene source', h).srcset = `${B}assets/scenes/hero-${k}-w.webp`; $('.scene img', h).src = `${B}assets/scenes/hero-${k}-t.webp`; press(); }, press = () => $$('[data-light]').forEach(b => b.setAttribute('aria-pressed', b.dataset.light === h.dataset.t));
    $$('[data-light]').forEach(b => b.onclick = () => set(b.dataset.light)); press();
    const n = uae(); $('[data-clock]').textContent = t('It is ', 'الساعة الآن ') + new Intl.DateTimeFormat(ar ? 'ar-AE-u-nu-latn' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(n) + t(' in Dubai', ' في دبي');
  },
  shop: listing, skincare: listing, face: listing, lips: listing, eyes: listing, fragrance: listing,
  product() {
    const d = JSON.parse($('#pd').textContent), f = $('[data-buy]'), qp = new URLSearchParams(location.search), E = f.elements;
    const cur = () => d.stock.find(s => s.colour === (d.colours.length ? E.shade.value : null) && s.size === E.size.value);
    if (qp.get('shade') && d.colours.some(c => c.id === qp.get('shade'))) $(`[name=shade][value="${qp.get('shade')}"]`).checked = true;
    if (d.sizes.length > 1 && !left(cur())) { const o = d.stock.find(s => s.colour === cur().colour && left(s)); if (o) $(`[name=size][value="${o.size}"]`).checked = true; }
    const im = $('.gal img'), first = im.src;
    const draw = u => {
      const v = cur(), n = left(v), z = d.sizes.find(x => x.id === v.size), c = d.colours.find(x => x.id === v.colour);
      if (c) { $('[data-sn]').textContent = c.name; $('[data-st]').textContent = c.note; const s = B + c.img; if (!im.src.endsWith(c.img)) { im.srcset = `${s.replace('.webp', '-s.webp')} 360w, ${s} 720w`; im.src = s; if (u) $('.gal ul').scrollTo({ left: 0, behavior: 'smooth' }); } if (u) history.replaceState(0, '', '?shade=' + c.id); }
      $$('.shade label').forEach(l => l.classList.toggle('no', !d.stock.some(s => s.colour === $('input', l).value && left(s)))); $$('.size label').forEach(l => l.classList.toggle('no', !d.stock.some(s => s.colour === v.colour && s.size === $('input', l).value && left(s))));
      $$('.info [data-price],.stick [data-price]').forEach(p => p.innerHTML = z.s ? `<span class="now sale">${aed(z.s)}</span> <s>${aed(z.p)}</s>` : aed(z.p));
      const k = $('[data-stk]'); k.className = 'stk' + (n && n <= 5 ? ' low' : ''); k.textContent = !n ? t('Sold out. Ask in chat when it is back.', 'نفد. اسألي في المحادثة عن موعد توفره.') : n <= 5 ? t(`Only ${n} left`, `بقي ${n} فقط`) : t('In stock', 'متوفر');
      [$('[data-add]'), $('[data-add2]')].forEach(b => { b.disabled = !n; b.textContent = n ? t('Add to bag', 'أضيفي إلى السلة') : t('Sold out', 'نفد'); }); E.qty.value = Math.max(1, Math.min(n || 1, parseInt(E.qty.value) || 1));
    };
    f.onchange = () => draw(1); $$('[data-q]').forEach(b => b.onclick = () => { E.qty.value = (parseInt(E.qty.value) || 1) + +b.dataset.q; draw(); });
    f.onsubmit = e => { e.preventDefault(); add(cur().sku, +E.qty.value); }; $('[data-add2]').onclick = () => add(cur().sku, 1); draw();
    const ul = $('.gal ul'), dots = $$('.gd i'), dot = () => { const i = Math.round(Math.abs(ul.scrollLeft) / ul.clientWidth); dots.forEach((x, j) => x.classList.toggle('on', i === j)); }; ul.addEventListener('scroll', dot, { passive: true }); dot();
    new IntersectionObserver(([e]) => $('.stick').hidden = e.isIntersecting || e.boundingClientRect.top > 0).observe($('.buy'));
    $$('[data-zoom]').forEach(b => b.onclick = () => { const i = $('img', b), g = D.createElement('dialog'); g.className = 'zoom'; g.style.setProperty('--c', getComputedStyle($('.pdp')).getPropertyValue('--c')); g.innerHTML = `<button class="ib x" type="button" aria-label="${t('Close', 'إغلاق')}">${ic('x')}</button><img src="${i.src}" alt="${esc(i.alt)}">`; g.onclick = () => { g.close(); g.remove(); }; D.body.append(g); g.showModal(); const m = $('img', g); m.onload = () => { g.scrollTop = (m.height - innerHeight) / 2; g.scrollLeft = (ar ? -1 : 1) * (m.width - innerWidth) / 2; }; });
  },
  async search() {
    const d = await data(), G = await load('ingredients.json')(), gl = Object.fromEntries(G.ingredients.map(i => [i.inci, i])), i = $('[name=q]'), nz = s => s.toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0640\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const syn = { sunscreen: 'spf', perfume: 'parfum scent', 'red lipstick': 'red lips', lipstick: 'lip', kajal: 'kohl', eyeliner: 'liner', bha: 'salicylic', 'vitamin c': 'ascorbic vitamin c', vegan: 'vegan', 'واقي شمس': 'واقي' };
    const ix = d.products.map(p => { const c = d.categories.find(x => x.id === p.category), k = p.contains; return { p, a: nz(p.name_en + ' ' + p.name_ar), b: nz([c.name_en, c.name_ar, ...p.colours.flatMap(x => [x.name_en, x.name_ar, x.note_en, x.note_ar]), p.id, p.vegan === 'yes' ? 'vegan نباتي' : '', k.fragrance === 'no' ? 'fragrance-free unscented بلا عطر' : 'scented', k.drying_alcohol === 'no' ? 'alcohol-free' : '', p.sale_price ? 'sale تخفيضات' : '', 'talc-free paraben-free sulphate-free'].join(' ')), c: nz(p.description_en + ' ' + p.description_ar + ' ' + p.specs.map(s => s.value_en + ' ' + s.value_ar).join(' ')), g: nz([...p.ingredients_inci, ...p.may_contain].map(x => x + ' ' + gl[x].name_en + ' ' + gl[x].name_ar).join(' ')) }; });
    const go = () => {
      const q = nz(i.value.trim()); history.replaceState(0, '', q ? '?q=' + encodeURIComponent(i.value.trim()) : location.pathname); if (!q) { $('[data-results]').innerHTML = ''; $('[data-n]').textContent = ''; return; }
      const w = q.split(/\s+/).map(x => x.length > 3 && /s$/.test(x) ? x.slice(0, -1) : x).map(x => x.length > 4 && x.startsWith('ال') ? x.slice(2) : x), sc = x => { let s = 0; for (const k of w) { const alts = [k, ...(syn[k] || syn[q] || '').split(' ').filter(Boolean)]; const m = Math.max(...alts.map(k => x.a.includes(k) ? 10 : x.b.includes(k) ? 5 : x.c.includes(k) ? 3 : x.g.includes(k) ? 2 : 0)); if (!m) return 0; s += m; } return s; };
      const r = ix.map(x => [sc(x), x.p]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
      $('[data-n]').textContent = r.length ? t(`${count(r.length)} for “${i.value.trim()}”`, `${count(r.length)} لعبارة «${i.value.trim()}»`) : t(`Nothing for “${i.value.trim()}”. Try a product type, a shade or an ingredient.`, `لا نتائج لعبارة «${i.value.trim()}». جربي نوع منتج أو درجة أو مكونا.`); $('[data-results]').innerHTML = r.map(p => card(p, d)).join(''); marks();
    };
    let h; i.oninput = () => { clearTimeout(h); h = setTimeout(go, 120); }; i.form.onsubmit = e => { e.preventDefault(); go(); i.blur(); }; $$('[data-sugg] button').forEach(b => b.onclick = () => { i.value = b.textContent; go(); }); i.value = new URLSearchParams(location.search).get('q') || ''; go(); if (!i.value) i.focus();
  },
  cart: drawCart, saved: drawSaved, checkout, pay, order, track, returns,
  faq() { const i = $('[data-faqs]'); i.oninput = () => { const q = i.value.trim().toLowerCase(); $$('.prose section').forEach(s => { let n = 0; $$('details', s).forEach(x => { const m = !q || x.textContent.toLowerCase().includes(q); x.hidden = !m; x.open = !!q && m; n += m; }); s.hidden = !n; }); }; },
  'size-guide'() {
    const f = $('[data-finder]'), M = { 1: ['n10', 'n10', 'n10'], 2: ['w15', 'n20', 'n20'], 3: ['w25', 'n30', 'n30'], 4: ['w35', 'n40', 'n40'], 5: ['w45', 'n50', 'n50'], 6: ['c55', 'c55', 'c55'] };
    f.onchange = async () => { const a = f.d.value, u = f.u.value; if (!a || !u) return; const d = await data(), p = d.products.find(x => x.slug === 'second-look-foundation'), c = p.colours.find(x => x.id === M[a]['wnc'.indexOf(u) === 2 ? 2 : 'wnc'.indexOf(u)]), n = left(p.stock.find(s => s.colour === c.id)); $('[data-fres]').innerHTML = `<div class="match"><i style="background:${c.hex}"></i><div><b>${t('Try ', 'جربي ')}${esc(F(c, 'name'))}</b><p style="margin:0">${esc(F(c, 'note'))}. ${n ? t('In stock.', 'متوفرة.') : t('Sold out right now.', 'نفدت حاليا.')}</p></div><a class="btn" href="product/${p.slug}.html?shade=${c.id}">${t('See this shade', 'عرض هذه الدرجة')}</a></div>`; };
  },
  ingredients() {
    const i = $('[data-gsearch]'), n = $('[data-gn]'), g = $$('.gi'), open = () => { const x = location.hash && D.getElementById(location.hash.slice(1)); if (x) { x.open = true; x.scrollIntoView(); } };
    i.oninput = () => { const q = i.value.trim().toLowerCase(); let k = 0; g.forEach(x => { x.hidden = q && !x.dataset.s.includes(q); k += !x.hidden; }); n.textContent = q ? (k ? t(`${k} found`, `النتائج: ${k}`) : t('We do not use that in any product.', 'لا نستخدم هذا المكون في أي منتج.')) : ''; }; open(); addEventListener('hashchange', open);
  },
  async contact() {
    const pol = await policy(), n = uae(), k = dn[n.getUTCDay()], h = pol.support.chat[k], m = mins(n), open = h && m >= hhmm(h[0]) && m < hhmm(h[1]); $(`[data-day=${k}]`).classList.add('now-d');
    $('[data-open-now]').textContent = open ? t(`Chat is open now, until ${h[1]}.`, `المحادثة مفتوحة الآن حتى ${h[1]}.`) : t('Chat is closed right now. Leave a message and we will reply.', 'المحادثة مغلقة الآن. اتركي رسالة وسنرد عليك.');
    const f = $('[data-contact]'); f.onsubmit = e => { e.preventDefault(); const bad = check(f, { cname: v => v.length > 1, cmail: v => /^\S+@\S+\.\S+$/.test(v), msg: v => v.length > 4 }); if (bad) return bad.focus(); f.innerHTML = `<h2>${t('Demo message done.', 'تمت الرسالة التجريبية.')}</h2><p>${t('In a real shop you would get a reply within 24 hours. Nothing was sent.', 'في متجر حقيقي يصلك الرد خلال 24 ساعة. لم يرسل أي شيء.')}</p>`; };
  }
};
const MSG = { name: ['Enter your full name.', 'أدخلي الاسم الكامل.'], cname: ['Enter your name.', 'أدخلي الاسم.'], phone: ['Enter a UAE mobile, like 050 123 4567.', 'أدخلي رقم جوال إماراتي مثل 050 123 4567.'], email: ['Enter an email like name@example.com.', 'أدخلي بريدا مثل name@example.com.'], cmail: ['Enter an email like name@example.com.', 'أدخلي بريدا مثل name@example.com.'], area: ['Enter your area, like Jumeirah.', 'أدخلي المنطقة مثل جميرا.'], street: ['Enter your building, street and apartment.', 'أدخلي المبنى والشارع والشقة.'], msg: ['Write a short message.', 'اكتبي رسالة قصيرة.'] };
const tel = v => { v = v.replace(/[\s()-]/g, '').replace(/^(\+?971|00971)/, '0'); return /^05\d{8}$/.test(v) ? v : ''; };
function check(f, rules) { let first; for (const k in rules) { const i = f.elements[k], ok = rules[k](i.value.trim()), er = i.parentNode.querySelector('.err'); i.setAttribute('aria-invalid', !ok); er.hidden = ok; er.textContent = ok ? '' : t(...MSG[k]); er.id ||= 'e-' + k; i.setAttribute('aria-describedby', er.id); if (!ok) first ||= i; } return first; }

function listing() {
  const g = $('.plp'), cs = $$('.card', g), f = $('#filters form'), srt = $('[name=sort]'), mx = f.elements.max, u = new URLSearchParams(location.search), orig = [...cs], phone = matchMedia('(max-width:899px)'), dl = $('#filters');
  const many = ['cat', 'skin', 'fam', 'sizes'], flags = ['stock', 'sale', 'ret', 'ff', 'alc', 'nut', 'vegan'];
  for (const k of [...many, ...flags]) (u.get(k) || '').split(',').filter(Boolean).forEach(v => { const c = $(`[name=${k}][value="${v}"]`, f); if (c) c.checked = true; }); if (u.get('max')) mx.value = u.get('max'); srt.value = u.get('sort') || '';
  const go = () => {
    const q = new URLSearchParams(); let n = 0, on = 0; const val = k => $$(`[name=${k}]:checked`, f).map(c => c.value);
    const S = Object.fromEntries([...many, ...flags].map(k => [k, val(k)])); for (const k in S) if (S[k].length) { q.set(k, S[k].join(',')); on += S[k].length; } if (+mx.value < +mx.max) { q.set('max', mx.value); on++; } if (srt.value) q.set('sort', srt.value);
    $('output', f).textContent = aed(+mx.value);
    cs.forEach(c => { const x = c.dataset, ok = flags.every(k => !S[k].length || x[k] === '1') && +x.price <= +mx.value && many.every(k => !S[k].length || S[k].some(v => (x[k] || '').split(' ').includes(v) || (k === 'skin' && x.skin.split(' ').includes('all')))); c.hidden = !ok; n += ok; });
    const o = { low: (a, b) => a.dataset.price - b.dataset.price, high: (a, b) => b.dataset.price - a.dataset.price, az: (a, b) => a.dataset.name.localeCompare(b.dataset.name, L) }[srt.value]; (o ? [...cs].sort(o) : orig).forEach(c => g.append(c));
    $('[data-n]').textContent = count(n); $('.none').hidden = !!n; $('[data-fn]').textContent = on || ''; $('[data-show]').textContent = t(`Show ${count(n)}`, `عرض ${count(n)}`); history.replaceState(0, '', q.size ? '?' + q : location.pathname);
  };
  f.oninput = go; srt.onchange = go; f.onreset = () => setTimeout(go); f.onsubmit = e => e.preventDefault(); $('[data-clear]').onclick = () => f.reset(); go();
}

function drawSum() { if (page === 'checkout' && checkout.draw) checkout.draw(); }
async function checkout() {
  const [d, pol] = await Promise.all([data(), policy()]), f = $('[data-checkout]'), E = f.elements; let dr = {}; try { dr = JSON.parse(sessionStorage.getItem('talla.draft')) || {}; } catch { }
  for (const k in dr) if (E[k]) { if (E[k].type === 'checkbox') E[k].checked = dr[k]; else E[k].value = dr[k]; } E.emirate.value = st.get('emirate', 'dubai');
  if (new URLSearchParams(location.search).get('declined')) { const a = $('.alert'); a.hidden = false; a.textContent = t('The demo payment was declined, so no order was placed. Your bag is still here. Try again or pick another way to pay.', 'رفضت الدفعة التجريبية ولم ينشأ أي طلب. سلتك ما زالت هنا. حاولي مجددا أو اختاري طريقة دفع أخرى.'); }
  checkout.draw = () => {
    const o = { ship: E.ship.value, wrap: E.wrap.checked, pay: E.pay.value }, em = E.emirate.value, sd = sameDayOk(pol, em), si = $('[data-same] input'); si.disabled = !sd; $('[data-samenote]').textContent = sd ? t('Arrives today by 9 pm.', 'يصل اليوم قبل 9 مساء.') : F(pol.delivery.same_day, 'rule'); if (!sd && si.checked) { E.ship.value = 'standard'; o.ship = 'standard'; }
    let T = totals(d, pol, o); const cod = $('[name=pay][value=cod]'), cm = pol.payment.methods.find(m => m.id === 'cod').max_order_aed; cod.disabled = T.total - T.fee > cm; if (cod.disabled && cod.checked) { E.pay.value = 'card'; o.pay = 'card'; T = totals(d, pol, o); }
    const s = totals(d, pol, { ...o, ship: 'standard' }); $('[data-shipfee]').textContent = s.ship ? aed(s.ship) : t('Free', 'مجاني'); $('[data-giftnote]').hidden = !E.wrap.checked;
    $('[data-summary]').innerHTML = T.lines.length ? `<h2>${t('Your order', 'طلبك')}</h2><ul>${T.lines.map(l => lineHtml(l, false)).join('')}</ul>${codeHtml(T)}${totHtml(T)}` : empty; $('[data-place]').disabled = !T.lines.length; checkout.T = T; checkout.o = o;
  };
  f.onchange = checkout.draw; checkout.draw();
  $('[data-sample]').onclick = () => { Object.assign(E.name, { value: t('Layla Demo', 'ليلى تجربة') }); E.phone.value = '0500000000'; E.email.value = 'layla@example.com'; E.area.value = t('Jumeirah Village Circle', 'قرية جميرا الدائرية'); E.street.value = t('Sample Tower, Street 1, Apt 101', 'برج النموذج، شارع 1، شقة 101'); $$('.err', f).forEach(x => x.hidden = true); $$('[aria-invalid]', f).forEach(x => x.setAttribute('aria-invalid', false)); };
  f.onsubmit = e => {
    e.preventDefault(); const bad = check(f, { name: v => v.length > 2, phone: v => tel(v), email: v => /^\S+@\S+\.\S+$/.test(v), area: v => v.length > 1, street: v => v.length > 3 }); if (bad) return bad.focus();
    checkout.draw(); const T = checkout.T, o = checkout.o, over = T.lines.find(l => l.qty > left(l.v)); if (over) { const a = $('.alert'); a.hidden = false; a.textContent = t(`We only have ${left(over.v)} of ${F(over.p, 'name')} left. Change the quantity in your bag.`, `بقي ${left(over.v)} فقط من ${F(over.p, 'name')}. عدلي الكمية في السلة.`); return a.scrollIntoView({ block: 'center' }); }
    const x = eta(pol, T.em), dv = v => (new Date(v)).toISOString().slice(0, 10), share = l => { if (!T.disc) return 0; const base = T.lines.filter(q => T.elig === 'all' || !q.z.sale_price).reduce((a, q) => a + unit(q.z) * q.qty, 0); return T.elig === 'all' || !l.z.sale_price ? T.disc * unit(l.z) / base : 0; };
    const ord = { id: 'TL-' + (100000 + Math.floor(Math.random() * 799999)), at: Date.now(), name: E.name.value.trim(), phone: tel(E.phone.value), email: E.email.value.trim(), emirate: E.emirate.value, area: E.area.value.trim(), street: E.street.value.trim(), notes: E.notes.value.trim(), ship: o.ship, pay: o.pay, wrap: o.wrap, giftnote: o.wrap ? E.giftnote.value.trim() : '', step: 0, eta: o.ship === 'same_day' ? [dv(uae()), dv(uae())] : [dv(x.min), dv(x.max)], items: T.lines.map(l => ({ sku: l.v.sku, qty: l.qty, price: unit(l.z), paid: r2(unit(l.z) - share(l)) })), sub: T.sub, disc: T.disc, code: T.disc || T.freeShip ? T.code : '', shipFee: T.ship, wrapFee: T.wrap, codFee: T.fee, total: T.total, vat: T.vat };
    const dr = {}; ['name', 'phone', 'email', 'area', 'street', 'notes', 'giftnote', 'pay', 'ship'].forEach(k => dr[k] = E[k].value); dr.wrap = E.wrap.checked; try { sessionStorage.setItem('talla.draft', JSON.stringify(dr)); } catch { } st.set('pending', ord);
    if (API) return placeLive(ord, T);
    if (o.pay === 'cod') return finish(ord); location.href = 'pay.html';
  };
}
/* Checkout through the back office: it prices the basket again, holds the stock and gives the order number. */
async function placeLive(ord, T) {
  const a = $('.alert'), btn = $('[data-place]'), say = m => { btn.disabled = paused; a.hidden = false; a.textContent = m; a.scrollIntoView({ block: 'center' }); };
  if (paused) return say(PAUSED());
  btn.disabled = true;
  try {
    const q = await bo('/api/quotes', { items: ord.items.map(i => ({ sku: i.sku, qty: i.qty })), emirate: ord.emirate, code: ord.code || T.code || null, payment: ord.pay, gift_wrap: !!ord.wrap, same_day: ord.ship === 'same_day' });
    if (!q.ok || !q.j.ok) { const s = q.j.short && q.j.short[0]; return say(s ? t(`We only have ${s.available} of ${s.name} left. Change the quantity in your bag.`, `بقي ${s.available} فقط من ${s.name}. عدلي الكمية في السلة.`) : t('We could not price this order. Check the code and the payment, then try again.', 'لم نتمكن من تسعير الطلب. تحققي من الرمز وطريقة الدفع ثم حاولي مجددا.')); }
    ord.key ||= 'web-' + ord.id + '-' + ord.at;
    const r = await bo('/api/orders', { quote_id: q.j.quote_id, request_key: ord.key, name: ord.name, phone: ord.phone, area: ord.area, address: ord.street + (ord.notes ? ' (' + ord.notes + ')' : ''), lang: L });
    if (!r.ok) return say(r.j.error === 'price_changed' ? t(`The total is now ${aed(r.j.new_total)}. Check your order and place it again.`, `أصبح المجموع ${aed(r.j.new_total)}. راجعي طلبك ثم أرسليه مجددا.`) : r.j.error === 'out_of_stock' ? t('One item just sold out. Nothing was ordered. Check your bag.', 'نفد أحد المنتجات للتو. لم يتم الطلب. راجعي السلة.') : t('Nothing was ordered. Please try again.', 'لم يتم الطلب. حاولي مجددا.'));
    Object.assign(ord, { id: r.j.order_id, bo: true, sub: q.j.items_total, disc: q.j.discount, shipFee: q.j.delivery, wrapFee: q.j.gift_wrap, codFee: q.j.cod_fee, total: q.j.total, vat: q.j.vat_included, eta: [q.j.arrives_from, q.j.arrives_to] });
    st.set('pending', ord); if (ord.pay === 'cod') return finish(ord); location.href = 'pay.html';
  } catch { paused = true; pauseNote(); say(PAUSED()); }
}
function finish(o) { st.set('orders', [o, ...st.get('orders', [])]); const s = sold(); o.items.forEach(i => s[i.sku] = (s[i.sku] || 0) + i.qty); st.set('sold', s); st.set('cart', []); st.set('code', ''); st.set('pending', null); location.href = 'order.html?id=' + o.id + '&new=1'; }
function pay() {
  const o = st.get('pending'), el = $('[data-pay]'); if (!o) { el.innerHTML = `<h1 class="h">${t('Nothing to pay for.', 'لا يوجد ما يدفع.')}</h1><a class="btn" href="cart.html">${t('Back to bag', 'العودة إلى السلة')}</a>`; return; }
  const scr = () => { el.innerHTML = `<h1 class="h">${t('Demo payment', 'دفع تجريبي')}</h1><p>${t('This page stands in for a bank screen. There are no card fields and no money moves.', 'هذه الصفحة بديل عن شاشة البنك. لا توجد حقول بطاقة ولا تنتقل أي أموال.')}</p><div class="box"><dl class="tot">${row(t('Pay to', 'الدفع إلى'), t('Talla (demo)', 'طلة (تجريبي)'))}${row(t('Order', 'الطلب'), `<bdi>${o.id}</bdi>`)}${row(t('Method', 'الطريقة'), o.pay === 'wallet' ? t('Phone wallet', 'محفظة الهاتف') : t('Card', 'بطاقة'))}${row(t('Total', 'المجموع'), aed(o.total), 'g')}</dl></div><button class="btn" data-ok>${t('Approve payment', 'الموافقة على الدفع')}</button><button class="btn ghost" data-no>${t('Decline payment', 'رفض الدفع')}</button><a href="checkout.html">${t('Cancel and go back', 'إلغاء والعودة')}</a>`; $('[data-ok]').onclick = () => wait(async () => { if (o.bo) await bo('/api/payments/' + o.id + '/simulate', { result: 'paid' }).catch(() => 0); finish(o); }); $('[data-no]').onclick = () => wait(async () => { if (o.bo) await bo('/api/payments/' + o.id + '/simulate', { result: 'declined' }).catch(() => 0); st.set('pending', null); location.href = 'checkout.html?declined=1'; }); };
  const wait = f => { el.innerHTML = `<div class="spin"></div><p role="status">${t('Checking with the pretend bank', 'جار التحقق مع البنك الوهمي')}</p>`; setTimeout(f, 1300); }; scr();
}

/* ---- orders */
const STEPS = [['placed', 'Order placed', 'تم استلام الطلب'], ['packed', 'Packed', 'تم التجهيز'], ['shipped', 'On its way', 'في الطريق'], ['out_for_delivery', 'Out for delivery', 'خرج للتوصيل'], ['delivered', 'Delivered', 'تم التسليم']];
async function getOrder(id, ph) {
  id = id.trim().toUpperCase(); if (/^\d+$/.test(id)) id = 'TL-' + id; const o = st.get('orders', []).find(o => o.id === id && (!ph || o.phone === ph));
  // The back office knows every order, from the chat or the website. Order number and mobile must both match.
  if (API && ((ph && ph !== 'x') || (o && o.bo))) { try { const r = await bo('/api/orders/lookup', { order_id: id, phone: o ? o.phone : ph }); if (r.ok) return fromBO(r.j, o ? o.phone : ph, o); if (o && o.bo) return; } catch { } }
  if (o) return { ...o, own: true };
  const [s, d, pol] = await Promise.all([demos(), data(), policy()]), x = s.orders.find(o => o.id === id && (!ph || o.phone === ph)); if (!x) return;
  const em = pol.delivery.emirates.find(e => e.id === x.emirate), items = x.items.map(i => { const u = unit(find(d, i.sku).z); return { ...i, price: u, paid: u }; }), sub = items.reduce((a, i) => a + i.price * i.qty, 0), ship = sub >= pol.delivery.free_delivery_threshold_aed ? 0 : em.fee_aed, cf = x.payment === 'cod' ? 10 : 0, at = Date.now() - x.days_ago * DAY, e = eta(pol, em, uae(at)), dv = v => new Date(v).toISOString().slice(0, 10);
  const step = STEPS.findIndex(q => q[0] === x.status); return { id: x.id, at, name: x.name, phone: x.phone, emirate: x.emirate, ship: 'standard', pay: x.payment, step: Math.max(0, step), cancelled: x.status === 'cancelled', eta: step === 4 ? [dv(e.min), dv(e.max)] : [dv(Math.max(e.min, uae())), dv(Math.max(e.max, uae()))], items, sub, disc: 0, shipFee: ship, wrapFee: 0, codFee: cf, total: sub + ship + cf, vat: r2((sub + ship + cf) * 5 / 105), deliveredAt: step === 4 ? Math.min(+e.max - 144e5, Date.now() - DAY) : 0, sample: true };
}
const fromBO = (x, ph, base) => { const step = { awaiting_payment: 0, paid: 0, cod: 0, placed: 0, packed: 1, out_for_delivery: 3, delivered: 4, returned: 4 }[x.status] ?? 0, items = x.items.map(i => ({ sku: i.sku, qty: i.qty, price: i.unit_price, paid: i.unit_price })), sub = items.reduce((a, i) => a + i.price * i.qty, 0); return { id: x.order_id, at: Date.parse(x.created_at), name: base ? base.name : '', phone: ph, emirate: x.emirate, ship: base ? base.ship : 'standard', pay: x.payment, step, cancelled: x.status === 'cancelled' || x.status === 'payment_failed', eta: [x.eta, x.eta], items, sub: base ? base.sub : sub, disc: base ? base.disc : 0, code: base ? base.code : '', shipFee: base ? base.shipFee : r2(x.total - sub - (x.payment === 'cod' ? 10 : 0)), wrapFee: base ? base.wrapFee : 0, codFee: x.payment === 'cod' ? 10 : 0, total: x.total, vat: r2(x.total * 5 / 105), deliveredAt: step === 4 ? Date.now() - DAY : 0, street: base ? base.street : '', area: base ? base.area : '', sample: true, live: true }; };
const upd = (id, ch) => { const os = st.get('orders', []), o = os.find(o => o.id === id); Object.assign(o, ch); st.set('orders', os); };
async function orderHtml(o, full) {
  const [d, pol] = await Promise.all([data(), policy()]), em = pol.delivery.emirates.find(e => e.id === o.emirate), ls = o.items.map(i => ({ ...find(d, i.sku), ...i })), dd = s => fmt(new Date(s + 'T00:00:00Z'));
  const when = o.cancelled ? t('Cancelled', 'ملغى') : o.step === 4 ? t('Delivered', 'تم التسليم') : t(`Arriving ${o.eta[0] === o.eta[1] ? dd(o.eta[0]) : dd(o.eta[0]) + ' to ' + dd(o.eta[1])}`, `يصل ${o.eta[0] === o.eta[1] ? dd(o.eta[0]) : dd(o.eta[0]) + ' إلى ' + dd(o.eta[1])}`);
  const pm = { card: t('Card (demo)', 'بطاقة (تجريبي)'), wallet: t('Phone wallet (demo)', 'محفظة الهاتف (تجريبي)'), cod: t('Cash on delivery', 'الدفع عند الاستلام') }[o.pay];
  return `<h2 style="margin-top:0">${when}</h2><p><bdi>${o.id}</bdi>, ${t('placed', 'بتاريخ')} ${fmt(uae(o.at))}</p>${o.cancelled ? `<p class="alert">${t('This order was cancelled. Paid orders are refunded in 5 to 7 business days.', 'ألغي هذا الطلب. تسترد الطلبات المدفوعة خلال 5 إلى 7 أيام عمل.')}</p>` : `<ol class="steps">${STEPS.map((s, i) => `<li class="${i <= o.step ? 'd' : ''} ${i < o.step ? 'b' : ''} ${i === o.step ? 'c' : ''}"${i === o.step ? ' aria-current="step"' : ''}><b>${t(s[1], s[2])}</b></li>`).join('')}</ol>`}
<div class="acts2">${o.own && !o.cancelled && o.step < 4 ? `<button class="btn ghost" type="button" data-next="${o.id}">${t('Demo: move to next step', 'تجربة: الانتقال للخطوة التالية')}</button>` : ''}${o.own && !o.cancelled && o.step < 1 ? `<button class="btn ghost" type="button" data-cancel="${o.id}">${t('Cancel order', 'إلغاء الطلب')}</button>` : ''}${o.step === 4 && !o.cancelled ? `<a class="btn ghost" href="returns.html?id=${o.id}">${t('Return something', 'إرجاع منتج')}</a>` : ''}${full ? `<button class="btn ghost" type="button" onclick="print()">${t('Print invoice', 'طباعة الفاتورة')}</button>` : ''}</div>
<ul>${ls.map(l => lineHtml(l, false)).join('')}</ul><dl class="tot">${row(t('Items', 'المنتجات'), aed(o.sub))}${o.disc ? row(t('Discount ', 'الخصم ') + o.code, '-' + aed(o.disc)) : ''}${row(t('Delivery to ', 'التوصيل إلى ') + F(em, 'name'), o.shipFee ? aed(o.shipFee) : t('Free', 'مجاني'))}${o.wrapFee ? row(t('Gift wrap', 'تغليف الهدية'), aed(o.wrapFee)) : ''}${o.codFee ? row(t('Cash fee', 'رسوم الدفع النقدي'), aed(o.codFee)) : ''}${row(t('Total', 'المجموع'), aed(o.total), 'g')}${row(t('VAT included', 'الضريبة المشمولة'), aed(o.vat))}${row(t('Payment', 'الدفع'), pm)}</dl>${full && o.street ? `<h3>${t('Delivery address', 'عنوان التوصيل')}</h3><p>${esc(o.name)}<br>${esc(o.street)}, ${esc(o.area)}, ${F(em, 'name')}<br><bdi>${esc(o.phone)}</bdi></p>${o.giftnote ? `<h3>${t('Gift note', 'رسالة الهدية')}</h3><p>${esc(o.giftnote)}</p>` : ''}` : ''}`;
}
const orderActs = (el, redraw) => el.addEventListener('click', e => { const b = e.target.closest('[data-next],[data-cancel]'); if (!b) return; const id = b.dataset.next || b.dataset.cancel, o = st.get('orders', []).find(o => o.id === id); if (b.dataset.next) upd(id, { step: o.step + 1, ...(o.step + 1 === 4 ? { deliveredAt: Date.now() } : {}) }); else { upd(id, { cancelled: true }); const s = sold(); o.items.forEach(i => s[i.sku] = Math.max(0, (s[i.sku] || 0) - i.qty)); st.set('sold', s); toast(t('Order cancelled', 'ألغي الطلب')); } redraw(); });
async function order() {
  const q = new URLSearchParams(location.search), el = $('[data-order]'), draw = async () => { const o = await getOrder(q.get('id') || ''); el.innerHTML = o && (o.own || o.sample) ? `<h1 class="h">${q.get('new') && !o.cancelled ? t(`Thank you, ${esc(o.name.split(' ')[0])}. It's in.`, `شكرا ${esc(o.name.split(' ')[0])}. وصلنا طلبك.`) : t('Your order', 'طلبك')}</h1>${q.get('new') ? `<p class="note">${t('This is a demo order. Nothing will be charged or delivered. Save the number to try tracking and returns.', 'هذا طلب تجريبي. لن يخصم أو يوصل أي شيء. احتفظي بالرقم لتجربة التتبع والإرجاع.')}</p>` : ''}<div class="prose" style="padding-inline:0;margin:0">${await orderHtml(o, true)}</div>` : `<h1 class="h">${t('We cannot find that order.', 'لم نجد هذا الطلب.')}</h1><p>${t('Orders are kept in the browser you used to place them.', 'تحفظ الطلبات في المتصفح الذي استخدمته.')}</p><p><a class="btn" href="track.html">${t('Track an order', 'تتبع الطلب')}</a></p>`; }; orderActs(el, draw); draw();
}
const notFound = `<p class="alert">${t('No order matches that number and mobile. Check both and try again.', 'لا يوجد طلب يطابق الرقم والجوال. تحققي منهما وحاولي مجددا.')}</p>`;
async function track() {
  const f = $('[data-track]'), out = $('[data-result]'), go = async () => { const o = await getOrder(f.elements.id.value, tel(f.phone.value) || 'x'); out.innerHTML = o ? `<div class="box">${await orderHtml(o)}</div>` : notFound; }; f.onsubmit = e => { e.preventDefault(); go(); }; orderActs(out, go);
  const all = [...st.get('orders', []).map(o => ({ id: o.id, phone: o.phone, l: t('Yours', 'طلبك') })), ...(await demos()).orders.map(o => ({ id: o.id, phone: o.phone, l: o.status === 'cancelled' ? t('Cancelled', 'ملغى') : t(...STEPS.find(s => s[0] === o.status).slice(1)) }))];
  $('[data-demos]').innerHTML = all.map(o => `<button type="button" data-id="${o.id}" data-ph="${o.phone}"><bdi>${o.id}</bdi> ${o.l}</button>`).join(''); $('[data-demos]').onclick = e => { const b = e.target.closest('button'); if (b) { f.elements.id.value = b.dataset.id; f.phone.value = b.dataset.ph; go(); out.scrollIntoView({ block: 'start' }); } };
}
async function returns() {
  const f = $('[data-return]'), out = $('[data-rresult]'), R = JSON.parse(out.dataset.reasons), pol = await policy(), d = await data(), RT = pol.returns, q = new URLSearchParams(location.search).get('id');
  const go = async () => {
    const o = await getOrder(f.elements.id.value, tel(f.phone.value) || 'x'); if (!o) { out.innerHTML = notFound; return; } if (o.cancelled || o.step < 4) { out.innerHTML = `<p class="alert">${o.cancelled ? t('This order was cancelled, so there is nothing to return.', 'ألغي هذا الطلب فلا يوجد ما يرجع.') : t('This order has not been delivered yet. You can start a return once it arrives.', 'لم يسلم هذا الطلب بعد. يمكنك بدء الإرجاع عند وصوله.')}</p>`; return; }
    const age = Math.floor((Date.now() - o.deliveredAt) / DAY), ls = o.items.map(i => ({ ...find(d, i.sku), ...i }));
    out.innerHTML = `<form class="box" data-rform><h3>${t(`Delivered ${age === 0 ? 'today' : age + (age === 1 ? ' day' : ' days') + ' ago'}`, age === 0 ? 'سلم اليوم' : `سلم قبل ${age} يوما`)}</h3><p>${t('What is coming back?', 'ما الذي ترغبين في إرجاعه؟')}</p>${ls.map((l, i) => `<label class="opt"><input type="checkbox" name="it" value="${i}"><span><b>${esc(F(l.p, 'name'))}</b><small>${esc(vname(l))}, ${aed(l.paid * l.qty)}</small></span></label>`).join('')}<div class="fld" style="margin-top:1rem"><label for="rr">${t('Why?', 'ما السبب؟')}</label><select id="rr" name="why">${R.map(r => `<option value="${r[0]}">${esc(r[1])}</option>`).join('')}</select></div><label class="opt"><input type="checkbox" name="opened"><span>${t('It has been opened', 'تم فتحه')}</span></label><div data-verdict aria-live="polite"></div></form>`;
    const g = $('[data-rform]'), V = $('[data-verdict]'); g.onsubmit = e => e.preventDefault(); g.onchange = () => {
      const its = $$('[name=it]:checked', g).map(c => ls[c.value]), why = g.why.value, op = g.opened.checked; if (!its.length) { V.innerHTML = ''; return; } const no = [], ok = [];
      its.forEach(l => { const n = F(l.p, 'name'); if (why === 'mind') { if (age > RT.window_days) no.push([n, t(`The ${RT.window_days} days are over.`, `انتهت مدة ${RT.window_days} يوما.`)]); else if (l.p.returnable === 'no') no.push([n, F(l.p, 'returnable_note')]); else if (op) no.push([n, t('Opened products cannot be returned.', 'لا يمكن إرجاع المنتجات المفتوحة.')]); else ok.push([l, l.qty]); } else if (why === 'reaction') age > 30 ? no.push([n, t('The 30 days for skin reactions are over.', 'انتهت مدة 30 يوما لحالات التحسس.')]) : ok.push([l, 1]); else age > 7 ? no.push([n, t('Tell us about faults within 7 days. After that, the warranty covers it.', 'أبلغينا عن العيوب خلال 7 أيام. بعد ذلك يشملها الضمان.')]) : ok.push([l, l.qty]); });
      const items = ok.reduce((a, [l, n]) => a + l.paid * n, 0), fee = why === 'mind' && ok.length ? RT.pickup_fee_aed : 0, whole = ['faulty', 'wrong'].includes(why) && ok.length === ls.length ? o.shipFee : 0, tot = Math.max(0, r2(items - fee + whole));
      V.innerHTML = no.map(n => `<p class="alert"><b>${esc(n[0])}</b><br>${n[1]}</p>`).join('') + (ok.length ? `<dl class="tot">${row(t('Items', 'المنتجات'), aed(items))}${fee ? row(t('Pickup', 'الاستلام'), '-' + aed(fee)) : row(t('Pickup', 'الاستلام'), t('Free', 'مجاني'))}${whole ? row(t('Delivery refunded', 'استرداد التوصيل'), aed(whole)) : ''}${row(t('Refund', 'المبلغ المسترد'), aed(tot), 'g')}</dl><p>${t('Refunded 5 to 7 business days after it reaches us.', 'يسترد خلال 5 إلى 7 أيام عمل من وصوله إلينا.')} ${o.pay === 'cod' ? t('By bank transfer or store credit. We arrange that in chat and never ask for details here.', 'بتحويل بنكي أو رصيد في المتجر. نرتب ذلك عبر المحادثة ولا نطلب البيانات هنا.') : ''}</p><button type="button" class="btn" data-go>${t('Confirm demo return', 'تأكيد الإرجاع التجريبي')}</button>` : '');
      const b = $('[data-go]'); if (b) b.onclick = () => { out.innerHTML = `<div class="box"><h3>${t('Return booked', 'تم حجز الإرجاع')} <bdi>R-${o.id.slice(3)}</bdi></h3><p>${t(`Pickup is on ${fmt(addDays(pol, uae(), 1))}, between 10 am and 9 pm. Refund: ${aed(tot)}. This is a demo, so nobody will come.`, `الاستلام يوم ${fmt(addDays(pol, uae(), 1))} بين 10 صباحا و9 مساء. المبلغ المسترد: ${aed(tot)}. هذا تجريبي ولن يأتي أحد.`)}</p></div>`; };
    };
  };
  f.onsubmit = e => { e.preventDefault(); go(); }; if (q) { const o = await getOrder(q); if (o) { f.elements.id.value = o.id; f.phone.value = o.phone; go(); } }
}

/* ---- ingredient checker (home and ingredients pages) */
$$('[data-checker]').forEach(k => k.addEventListener('click', async e => {
  const b = e.target.closest('[data-flag]'); if (!b) return; $$('[data-flag]', k).forEach(x => x.setAttribute('aria-pressed', x === b)); const d = await data(), f = b.dataset.flag, ps = d.products.filter(p => p.ingredients_inci.length), yes = ps.filter(p => p.contains[f] === 'yes'), no = ps.filter(p => p.contains[f] === 'no'), nm = d.contains_labels[f][L], li = a => `<ul>${a.map(p => `<li><a href="${P}product/${p.slug}.html">${esc(F(p, 'name'))}</a></li>`).join('')}</ul>`;
  $('.res', k).innerHTML = !yes.length ? `<h3>${t(`None of our products contain this: ${nm}.`, `لا يوجد أي منتج لدينا يحتوي على: ${nm}.`)}</h3>` : `<h3>${t(`${yes.length} of ${ps.length} contain it: ${nm}`, `${yes.length} من ${ps.length} تحتوي على: ${nm}`)}</h3>${li(yes)}<details><summary><b>${t(`See the ${no.length} without it`, `عرض ${no.length} منتجا بدونه`)}</b></summary>${li(no)}</details>`;
}));
badge(); marks(); drawEta(); if (init[page]) Promise.resolve(init[page]()).catch(e => { console.error(e); toast(t('Something did not load. Refresh the page.', 'لم يتم تحميل جزء من الصفحة. حدثي الصفحة.')); });
})();
