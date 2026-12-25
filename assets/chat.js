/* openChat(productId) is the one function behind every chat button.
   openChat()                 general help
   openChat('TL-201')         "Ask about this product"
   openChat('TL-201','order') "Order in chat"
   Connect a widget by defining window.tallaChat = function (context) {...} in chat-widget.html.
   The same context is also sent as a "talla:chat" event on window. */
window.openChat = async function (productId, intent) {
  const d = document.documentElement, ar = d.lang === 'ar', base = d.dataset.base || '';
  intent = productId ? (intent || 'ask') : 'help';
  let product = null, variant = null, qty = 1;
  if (productId) {
    const data = await (window.tallaData ? tallaData() : fetch(base + 'products.json').then(r => r.json())), p = data.products.find(x => x.id === productId || x.slug === productId);
    if (p) {
      const f = document.querySelector('[data-buy]'), here = f && document.getElementById('pd') && JSON.parse(document.getElementById('pd').textContent).id === p.id;
      const c = here && f.elements.shade ? f.elements.shade.value : p.default_colour, z = here ? f.elements.size.value : p.sizes[0].id;
      const v = p.stock.find(s => s.colour === c && s.size === z) || p.stock[0], col = p.colours.find(x => x.id === v.colour), siz = p.sizes.find(x => x.id === v.size), L = ar ? 'ar' : 'en';
      if (here) qty = +f.elements.qty.value || 1;
      product = { id: p.id, name: p['name_' + L], price_aed: siz.sale_price || siz.price_aed, url: new URL(base + (ar ? 'ar/' : '') + 'product/' + p.slug + '.html', location.href).href };
      variant = { sku: v.sku, shade: col ? col['name_' + L] : null, size: siz['label_' + L], in_stock: v.qty > 0 };
    }
  }
  const nm = product ? product.name + (variant.shade ? (ar ? '، درجة ' : ', shade ') + variant.shade : '') + (ar ? '، ' : ', ') + variant.size + ' (' + product.id + ')' : '';
  const message = intent === 'order' ? (ar ? `أرغب في طلب ${qty} من ${nm}.` : `I'd like to order ${qty} x ${nm}.`) : intent === 'ask' ? (ar ? `لدي سؤال عن ${nm}.` : `I have a question about ${nm}.`) : (ar ? 'مرحبا، أحتاج إلى مساعدة.' : 'Hi, I need some help.');
  const context = { intent, message, product, variant, quantity: qty, lang: ar ? 'ar' : 'en', page: location.href };
  window.dispatchEvent(new CustomEvent('talla:chat', { detail: context }));
  if (typeof window.tallaChat === 'function') return window.tallaChat(context);
  // Shown only until a widget is connected
  let g = document.getElementById('chatdlg'); if (g) g.remove();
  g = document.createElement('dialog'); g.id = 'chatdlg'; g.className = 'sheet chatdlg';
  g.innerHTML = `<button class="ib x" type="button" aria-label="${ar ? 'إغلاق' : 'Close'}"><svg class="ic" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button><h2>${ar ? 'المحادثة غير متصلة بعد' : "Chat isn't connected yet"}</h2><p>${ar ? 'عند إضافة أداة المحادثة ستصل هذه الرسالة إلى الوكيل مع تفاصيل المنتج.' : 'Once the chat widget is added, the agent gets this message with the product details.'}</p><textarea rows="3" readonly></textarea><button type="button" class="btn" data-c>${ar ? 'نسخ الرسالة' : 'Copy message'}</button>`;
  g.querySelector('textarea').value = message; g.querySelector('.x').onclick = () => g.close();
  g.querySelector('[data-c]').onclick = e => { const t = g.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(message) : Promise.reject()).catch(() => document.execCommand('copy')); e.target.textContent = ar ? 'تم النسخ' : 'Copied'; };
  document.body.appendChild(g); g.showModal();
};
