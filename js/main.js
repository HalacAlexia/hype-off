{
  const C = window.HYPEOFF_CONFIG || {youtube:{}};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // meniu pe telefon
  const burger = document.querySelector('.burger'), nav = document.querySelector('.nav');
  if (burger && nav) burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.textContent = open ? '✕' : '☰';
  });

  // apariții la derulare, bare și cifre care cresc
  const fmt = (v, d) => v.toLocaleString('ro-RO', {minimumFractionDigits: d, maximumFractionDigits: d});
  const count = el => {
    const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '';
    if (reduce) { el.textContent = fmt(end, dec) + suf; return; }
    const t0 = performance.now(), dur = 1100;
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * e, dec) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(count);
    el.querySelectorAll('.bar .t i').forEach(i => i.style.width = i.dataset.w + '%');
    io.unobserve(el);
  }), {threshold: .15});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // videoclipuri: YouTube dacă e completat în config.js, altfel fișierul local
  document.querySelectorAll('.video[data-key]').forEach(box => {
    const k = box.dataset.key, id = (C.youtube || {})[k], yt = id && C.preferaYoutube !== false && location.protocol !== 'file:'; // YouTube refuză playerul în paginile deschise direct din fișier (eroarea 153)
    if (yt) {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id);
      f.title = box.dataset.title || 'Videoclip HYPE/OFF';
      f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.loading = 'lazy'; f.referrerPolicy = 'strict-origin-when-cross-origin'; box.appendChild(f);
    } else {
      const v = document.createElement('video');
      v.controls = true; v.preload = 'none'; v.playsInline = true;
      v.poster = box.dataset.poster; v.src = box.dataset.local;
      v.setAttribute('aria-label', box.dataset.title || 'Videoclip HYPE/OFF');
      box.appendChild(v);
    }
    const link = document.querySelector('.vlink[data-for="' + k + '"]');
    if (link) {
      const a = document.createElement('a');
      a.href = id ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) : C.youtubeCanal;
      a.textContent = id ? 'Deschide videoclipul pe YouTube' : 'Canalul nostru de YouTube';
      a.target = '_blank'; a.rel = 'noopener'; link.appendChild(a);
    }
  });
  document.querySelectorAll('[data-link]').forEach(a => {
    const v = C[a.dataset.link]; if (v) { a.href = v; a.closest('li[hidden]')?.removeAttribute('hidden'); }
  });

  // calculatorul: prețul în ore de muncă (2.699 de lei net ÷ 166,67 ore ≈ 16,2 lei/oră)
  const calc = document.getElementById('calc');
  if (calc) {
    const RATE = 16.2, price = calc.querySelector('#pret'), freq = calc.querySelector('#frecventa');
    const out = {h: document.getElementById('ore'), y: document.getElementById('an'), yh: document.getElementById('anore'), txt: document.getElementById('oretxt')};
    const de = n => (n % 100 === 0 || n % 100 >= 20) && n !== 0 ? ' de ' : ' ';
    const hm = h => { const m = Math.round(h * 60), H = Math.floor(m / 60), M = m % 60;
      const hs = H ? H + (H === 1 ? ' oră' : de(H) + 'ore') : '', ms = M ? M + (M === 1 ? ' minut' : de(M) + 'minute') : '';
      return hs && ms ? hs + ' și ' + ms : (hs || ms || 'mai puțin de un minut'); };
    const nr = (n, one, many) => { const r = Math.round(n); return r === 1 ? '1 ' + one : fmt(r, 0) + de(r) + many; };
    const run = () => {
      const p = Math.max(0, parseFloat(String(price.value).replace(',', '.')) || 0), f = +freq.value;
      const h = p / RATE;
      out.h.textContent = fmt(h, 1);
      out.txt.textContent = !p ? 'Scrie un preț ca să vezi rezultatul.' : (h * 60 < 0.5 ? 'adică mai puțin de un minut de muncă la salariul minim net.' : 'adică aproximativ ' + hm(h) + ' de muncă la salariul minim net.');
      const year = p * f * 52;
      out.y.textContent = f ? nr(year, 'leu', 'lei') + ' pe an' : 'se plătește o singură dată, nu se repetă.';
      out.yh.textContent = !f ? '' : (year / RATE < 0.5 ? 'adică mai puțin de o oră de muncă pe an.' : 'adică aproximativ ' + nr(year / RATE, 'oră', 'ore') + ' de muncă pe an.');
    };
    calc.addEventListener('input', run);
    calc.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { price.value = b.dataset.p; freq.value = b.dataset.f; run(); }));
    run();
  }

  // galeria de slide-uri
  const sl = document.querySelector('.slides');
  if (sl) {
    const go = d => sl.scrollBy({left: d * sl.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth'});
    document.querySelector('[data-prev]')?.addEventListener('click', () => go(-1));
    document.querySelector('[data-next]')?.addEventListener('click', () => go(1));
    sl.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  }

  // graficul bugetului (inel)
  const dn = document.getElementById('donut');
  if (dn) {
    const D = JSON.parse(dn.dataset.v), tot = D.reduce((s, d) => s + d[1], 0);
    let a = -Math.PI / 2, svg = '';
    const R = 100, r = 62, cx = 120, cy = 120;
    D.forEach(([n, v, col]) => {
      const b = a + v / tot * Math.PI * 2, L = b - a > Math.PI ? 1 : 0;
      const p = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)].map(x => x.toFixed(2)).join(' ');
      svg += `<path d="M ${p(R, a)} A ${R} ${R} 0 ${L} 1 ${p(R, b)} L ${p(r, b)} A ${r} ${r} 0 ${L} 0 ${p(r, a)} Z" fill="${col}" stroke="#1B1F3B" stroke-width="1.5"><title>${n}: ${v.toLocaleString('ro-RO')} €</title></path>`;
      a = b;
    });
    svg += `<text x="120" y="116" text-anchor="middle" font-family="Space Mono" font-weight="700" font-size="26" fill="#1B1F3B">${tot.toLocaleString('ro-RO')} €</text><text x="120" y="140" text-anchor="middle" font-size="13" fill="#4a4e6a">≈ 50 € pe elev</text>`;
    dn.innerHTML = svg;
  }

  // etichete pentru tabelele care se stivuiesc pe telefon
  document.querySelectorAll('table.stack').forEach(t => {
    const h = [...t.querySelectorAll('thead th')].map(th => th.textContent);
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((c, i) => c.dataset.l = h[i] || ''));
  });

  const y = document.getElementById('an-curent'); if (y) y.textContent = '2026';
}
// Mărirea capturilor la clic
(function(){
  const imgs=document.querySelectorAll('.shots img'); if(!imgs.length) return;
  const lb=document.createElement('div'); lb.className='lb'; lb.setAttribute('role','dialog'); lb.setAttribute('aria-label','Captură mărită');
  lb.innerHTML='<img alt=""><p></p>'; document.body.appendChild(lb);
  const close=()=>lb.classList.remove('open');
  imgs.forEach(i=>{i.tabIndex=0; const open=()=>{lb.querySelector('img').src=i.src; lb.querySelector('img').alt=i.alt; lb.querySelector('p').textContent=(i.closest('figure').querySelector('figcaption')||{}).textContent||''; lb.classList.add('open');};
    i.addEventListener('click',open); i.addEventListener('keydown',e=>{if(e.key==='Enter')open();});});
  lb.addEventListener('click',close); document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
})();
// Ascunde linkul .pptx dacă fișierul nu există pe server (de ex. în previzualizare)
document.querySelectorAll('a[href$=".pptx"]').forEach(a=>{
  if(location.protocol==='file:') return;
  fetch(a.getAttribute('href'),{method:'HEAD'}).then(r=>{if(!r.ok) a.remove();}).catch(()=>a.remove());
});
