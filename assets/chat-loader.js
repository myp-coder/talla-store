/* Loads /chat-widget.html once per page and runs any scripts inside it. */
(function () {
  var base = document.documentElement.dataset.base || '';
  fetch(base + 'chat-widget.html').then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
    var box = document.createElement('template'); box.innerHTML = h;
    var queue = Promise.resolve();
    Array.from(box.content.childNodes).forEach(function (n) {
      if (n.nodeName !== 'SCRIPT') { if (n.nodeType === 1) document.body.appendChild(n); return; }
      queue = queue.then(function () {
        return new Promise(function (done) {
          var s = document.createElement('script');
          Array.from(n.attributes).forEach(function (a) { s.setAttribute(a.name, a.value); });
          s.textContent = n.textContent;
          if (s.src) { s.onload = s.onerror = done; } else { setTimeout(done); }
          document.body.appendChild(s);
        });
      });
    });
  }).catch(function () {});
})();
