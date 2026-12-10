(() => {
  const st = {
    deals: [],
    cfg: {},
    cat: 'Tümü',
    store: 'all',
    sort: 'newest',
    couponOnly: false,
    q: ''
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s = '') => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const fmtPrice = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return '';
    return n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
  };

  const relTime = (ts) => {
    if (!ts) return '';
    const diffMin = Math.floor((Date.now() / 1000 - Number(ts)) / 60);
    if (diffMin < 2) return 'Az önce';
    if (diffMin < 60) return diffMin + ' dk önce';
    const h = Math.floor(diffMin / 60);
    if (h < 24) return h + ' sa önce';
    return Math.floor(h / 24) + ' gün önce';
  };

  const toast = (msg) => {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2400);
  };

  const copyTxt = async (txt, msg) => {
    try {
      await navigator.clipboard.writeText(txt);
      toast(msg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove(); toast(msg);
    }
  };

  const dealHref = (d) => d.kod ? `/git/${encodeURIComponent(d.kod)}?src=vitrin` : (d.url || '#');

  function initTheme(defTheme) {
    const saved = localStorage.getItem('netfirsat_brand_theme');
    document.documentElement.setAttribute('data-theme', saved || defTheme || 'light');
    $('theme-btn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('netfirsat_brand_theme', next);
    });
  }

  function renderFeatured() {
    const box = $('featured-wrap');
    if (st.q || st.cat !== 'Tümü' || st.store !== 'all' || st.couponOnly || !st.deals.length) {
      box.classList.add('hidden');
      return;
    }
    const pin = String(st.cfg.one_cikan_kod || '').trim();
    let f = pin ? st.deals.find((d) => String(d.kod) === pin || String(d.urun_id) === pin) : null;
    if (!f) {
      f = [...st.deals].sort((a, b) => (Number(b.indirim) || 0) - (Number(a.indirim) || 0))[0];
    }
    if (!f) { box.classList.add('hidden'); return; }

    const imgHtml = f.img_url && f.img_url.startsWith('http')
      ? `<img src="${esc(f.img_url)}" alt="${esc(f.baslik)}" loading="eager">`
      : `<div class="noimg">NETFIRSAT.TR</div>`;
    const kupon = f.kupon_kodu || f.kampanya_not || '';

    box.innerHTML = `
      <article class="featured-card">
        <div class="featured-thumb" data-open="${esc(f.kod || f.urun_id)}">
          ${imgHtml}
          ${Number(f.indirim) > 0 ? `<span class="badge-ind">-%${Number(f.indirim)}</span>` : ''}
        </div>
        <div class="featured-info">
          <div class="meta-row">
            <span class="pill-hot">★ Günün Yıldız Fırsatı</span>
            <span class="pill-store">${esc(f.magaza || 'MAĞAZA')}</span>
            <span class="pill-cat">${esc(f.kategori_ad || 'Fırsat')}</span>
          </div>
          <h2 class="featured-title">${esc(f.baslik)}</h2>
          <div class="price-row">
            <span class="price-now" style="font-size:1.95rem">${fmtPrice(f.fiyat)}</span>
            ${Number(f.eski_fiyat) > Number(f.fiyat) ? `<span class="price-old">${fmtPrice(f.eski_fiyat)}</span>` : ''}
          </div>
          ${kupon ? `<button class="coupon-btn" type="button" data-copy="${esc(f.kupon_kodu || kupon)}"><span>🎟️ ${esc(kupon)}</span><span>Kopyala</span></button>` : ''}
          <div class="card-actions" style="max-width:380px">
            <a class="btn btn-primary" href="${dealHref(f)}" target="_blank" rel="sponsored noopener">Mağazada İncele ↗</a>
            <button class="btn btn-sec" type="button" data-open="${esc(f.kod || f.urun_id)}">Detay</button>
          </div>
        </div>
      </article>`;
    box.classList.remove('hidden');
  }

  function renderFilters() {
    const cats = ['Tümü', ...Array.from(new Set(st.deals.map((d) => d.kategori_ad).filter(Boolean)))];
    $('cat-pills').innerHTML = cats.map((c) =>
      `<button type="button" class="cat-btn ${st.cat === c ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');

    const stores = Array.from(new Set(st.deals.map((d) => d.magaza).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'tr'));
    const sel = $('store-sel');
    sel.innerHTML = '<option value="all">Tüm Mağazalar</option>' +
      stores.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    sel.value = stores.includes(st.store) ? st.store : 'all';
  }

  function filtered() {
    const q = st.q.trim().toLocaleLowerCase('tr-TR');
    let list = st.deals.filter((d) => {
      if (st.cat !== 'Tümü' && d.kategori_ad !== st.cat) return false;
      if (st.store !== 'all' && d.magaza !== st.store) return false;
      if (st.couponOnly && !((d.kupon_kodu || d.kampanya_not || '').trim())) return false;
      if (q) {
        const hay = `${d.baslik} ${d.magaza} ${d.kategori_ad} ${d.kampanya_not || ''} ${d.kupon_kodu || ''} ${d.kod || ''}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (st.sort === 'discount') return (Number(b.indirim) || 0) - (Number(a.indirim) || 0);
      if (st.sort === 'price-asc') return (Number(a.fiyat) || 0) - (Number(b.fiyat) || 0);
      if (st.sort === 'price-desc') return (Number(b.fiyat) || 0) - (Number(a.fiyat) || 0);
      return (Number(b.son_ts) || 0) - (Number(a.son_ts) || 0);
    });
    return list;
  }

  function renderGrid() {
    renderFeatured();
    const list = filtered();
    const grid = $('deals-grid');
    const empty = $('empty-state');
    const hasFilter = Boolean(st.q || st.cat !== 'Tümü' || st.store !== 'all' || st.couponOnly);
    $('reset-btn').classList.toggle('hidden', !hasFilter);
    $('results-count').textContent = `${list.length} doğrulanmış fırsat listeleniyor`;

    if (!list.length) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    grid.innerHTML = list.map((d) => {
      const id = d.kod || d.urun_id || '';
      const imgHtml = d.img_url && d.img_url.startsWith('http')
        ? `<img src="${esc(d.img_url)}" alt="${esc(d.baslik)}" loading="lazy">`
        : `<div class="noimg">NETFIRSAT</div>`;
      const kupon = d.kupon_kodu || d.kampanya_not || '';
      return `
        <article class="card" ${d.kod ? `id="urun-${esc(d.kod)}"` : ''}>
          <div class="thumb" data-open="${esc(id)}">
            ${imgHtml}
            ${Number(d.indirim) > 0 ? `<span class="badge-ind">-%${Number(d.indirim)}</span>` : ''}
          </div>
          <div class="card-body">
            <div class="card-top">
              <span class="pill-store">${esc(d.magaza || 'MAĞAZA')}</span>
              <span>${esc(relTime(d.son_ts))}</span>
            </div>
            <h3 class="card-title" data-open="${esc(id)}">${esc(d.baslik)}</h3>
            ${kupon ? `<button class="coupon-btn" type="button" data-copy="${esc(d.kupon_kodu || kupon)}"><span>🎟️ ${esc(kupon)}</span><span>Kopyala</span></button>` : ''}
            <div class="price-row">
              <span class="price-now">${fmtPrice(d.fiyat)}</span>
              ${Number(d.eski_fiyat) > Number(d.fiyat) ? `<span class="price-old">${fmtPrice(d.eski_fiyat)}</span>` : ''}
            </div>
            <div class="card-actions">
              <a class="btn btn-primary" href="${dealHref(d)}" target="_blank" rel="sponsored noopener">Fırsata Git ↗</a>
              <button class="btn btn-sec" type="button" data-open="${esc(id)}">Detay</button>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  function openModal(id) {
    const d = st.deals.find((x) => String(x.kod) === String(id) || String(x.urun_id) === String(id));
    if (!d) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#urun-${encodeURIComponent(d.kod || d.urun_id)}`;
    const shareTxt = `${d.baslik} — ${fmtPrice(d.fiyat)} (${d.magaza}) #Reklam`;
    const kupon = d.kupon_kodu || d.kampanya_not || '';
    const imgHtml = d.img_url && d.img_url.startsWith('http')
      ? `<img src="${esc(d.img_url)}" alt="${esc(d.baslik)}">`
      : `<div class="noimg">NETFIRSAT.TR</div>`;

    $('modal-body').innerHTML = `
      <div class="featured-thumb" style="margin-bottom:16px">${imgHtml}${Number(d.indirim) > 0 ? `<span class="badge-ind">-%${Number(d.indirim)}</span>` : ''}</div>
      <div class="meta-row" style="margin-bottom:10px">
        <span class="pill-store">${esc(d.magaza || 'MAĞAZA')}</span>
        <span class="pill-cat">${esc(d.kategori_ad || 'Fırsat')}</span>
        ${d.kod ? `<span class="pill-cat">Kod: #${esc(d.kod)}</span>` : ''}
      </div>
      <h2 style="margin:0 0 12px;font-size:1.25rem;line-height:1.35">${esc(d.baslik)}</h2>
      <div class="price-row" style="margin-bottom:14px">
        <span class="price-now" style="font-size:1.95rem">${fmtPrice(d.fiyat)}</span>
        ${Number(d.eski_fiyat) > Number(d.fiyat) ? `<span class="price-old">${fmtPrice(d.eski_fiyat)}</span>` : ''}
      </div>
      ${kupon ? `<button class="coupon-btn" style="margin-bottom:14px" type="button" data-copy="${esc(d.kupon_kodu || kupon)}"><span>🎟️ ${esc(kupon)}</span><span>Kopyala</span></button>` : ''}
      <a class="btn btn-primary" style="width:100%" href="${dealHref(d)}" target="_blank" rel="sponsored noopener">Mağazada İncele (${esc(d.magaza)}) ↗</a>
      <div class="share-row">
        <button class="btn btn-sec" style="height:34px;font-size:0.8rem" type="button" data-copy-link="${esc(shareUrl)}">Linki Kopyala</button>
        <a class="btn btn-sec" style="height:34px;font-size:0.8rem" href="https://wa.me/?text=${encodeURIComponent(shareTxt + ' ' + shareUrl)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn btn-sec" style="height:34px;font-size:0.8rem" href="https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTxt)}" target="_blank" rel="noopener">Telegram</a>
      </div>`;
    $('deal-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    $('deal-modal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function resetFilters() {
    st.cat = 'Tümü'; st.store = 'all'; st.couponOnly = false; st.q = '';
    $('search-input').value = '';
    $('search-clear').classList.add('hidden');
    $('coupon-chk').checked = false;
    $('store-sel').value = 'all';
    renderFilters(); renderGrid();
  }

  function bind() {
    $('search-input').addEventListener('input', (e) => {
      st.q = e.target.value;
      $('search-clear').classList.toggle('hidden', !st.q);
      renderGrid();
    });
    $('search-clear').addEventListener('click', () => {
      st.q = ''; $('search-input').value = ''; $('search-clear').classList.add('hidden'); renderGrid();
    });
    $('cat-pills').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      st.cat = b.getAttribute('data-cat'); renderFilters(); renderGrid();
    });
    $('store-sel').addEventListener('change', (e) => { st.store = e.target.value; renderGrid(); });
    $('sort-sel').addEventListener('change', (e) => { st.sort = e.target.value; renderGrid(); });
    $('coupon-chk').addEventListener('change', (e) => { st.couponOnly = e.target.checked; renderGrid(); });
    $('reset-btn').addEventListener('click', resetFilters);
    $('empty-reset').addEventListener('click', resetFilters);

    document.addEventListener('click', (e) => {
      const cp = e.target.closest('[data-copy]');
      if (cp) { copyTxt(cp.getAttribute('data-copy'), 'Kopyalandı: ' + cp.getAttribute('data-copy')); return; }
      const cl = e.target.closest('[data-copy-link]');
      if (cl) { copyTxt(cl.getAttribute('data-copy-link'), 'Fırsat bağlantısı kopyalandı'); return; }
      const op = e.target.closest('[data-open]');
      if (op) { openModal(op.getAttribute('data-open')); }
    });
    $('modal-x').addEventListener('click', closeModal);
    $('deal-modal').addEventListener('click', (e) => { if (e.target === $('deal-modal')) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  }

  async function boot() {
    const bust = 'v=' + Date.now();
    try {
      const [cRes, dRes] = await Promise.all([
        fetch('./site-config.json?' + bust),
        fetch('./firsatlar.json?' + bust)
      ]);
      if (cRes.ok) st.cfg = await cRes.json();
      if (dRes.ok) st.deals = await dRes.json();
    } catch {}

    initTheme(st.cfg.varsayilan_tema || 'light');
    bind();
    renderFilters();
    renderGrid();

    if (window.location.hash.startsWith('#urun-')) {
      openModal(decodeURIComponent(window.location.hash.slice('#urun-'.length)));
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
