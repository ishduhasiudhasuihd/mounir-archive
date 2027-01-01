/* Mohamed Mounir — Nubian archive
   Static site: reads data.json, renders albums by year, plays from
   YouTube / SoundCloud / Spotify embeds. No build step, no dependencies. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const state = { albums: [], q: '', sort: 'year-asc', src: 'all', era: 'all', open: null };

  /* ---------- helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const fmt = d => {
    const v = parseFloat(d);
    if (!v || Number.isNaN(v)) return '—';
    const m = Math.floor(v / 60), s = Math.round(v % 60);
    return `${m}:${pad(s === 60 ? 0 : s)}`;
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const vid = url => {
    const m = /(?:v=|youtu\.be\/|embed\/)([\w-]{11})/.exec(url || '');
    return m ? m[1] : null;
  };
  const spid = url => {
    const m = /track\/([A-Za-z0-9]+)/.exec(url || '');
    return m ? m[1] : null;
  };

  /* per-track playable sources, in order of preference */
  function sources(t) {
    const out = [];
    if (t.sc) out.push({ k: 'sc', label: 'SoundCloud', kind: 'sc' });
    if (t.yt) out.push({ k: 'yt', label: 'YouTube', kind: 'yt', official: t.yt_class === 'official' });
    if (t.dz) out.push({ k: 'dz', label: 'Deezer', kind: 'dz' });
    if (t.sp) out.push({ k: 'sp', label: 'Spotify', kind: 'sp' });
    return out;
  }
  const externalLinks = t => [
    t.sp && { label: 'Spotify', url: t.sp },
    t.ap && { label: 'Apple', url: t.ap },
    t.dz && { label: 'Deezer', url: t.dz },
    t.ag && { label: 'Anghami', url: t.ag },
    t.ng && { label: 'Nogomi', url: t.ng },
    t.mb && { label: 'MusicBrainz', url: t.mb }
  ].filter(Boolean);

  function embed(t, kind) {
    if (kind === 'yt') {
      const id = vid(t.yt);
      return id ? { url: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`, cls: 'yt' } : null;
    }
    if (kind === 'sc') {
      const u = encodeURIComponent(t.sc);
      return { url: `https://w.soundcloud.com/player/?url=${u}&color=%23e2a33c&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false`, cls: 'sc' };
    }
    if (kind === 'dz') {
      const m = /track\/(\d+)/.exec(t.dz || '');
      return m ? { url: `https://widget.deezer.com/widget/dark/track/${m[1]}?autoplay=true`, cls: 'dz' } : null;
    }
    if (kind === 'sp') {
      const id = spid(t.sp);
      return id ? { url: `https://open.spotify.com/embed/track/${id}?theme=0`, cls: 'sp' } : null;
    }
    return null;
  }

  /* Nubian-pattern placeholder for the 11 albums with no artwork */
  function placeholder(name) {
    const ch = (name || '؟').trim().charAt(0);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#0d3b47"/>
      <g fill="#2fb3b8" opacity=".22">
        <path d="M0 400L100 200l100 200z"/><path d="M200 400L300 200l100 200z"/>
      </g>
      <g fill="#e2a33c" opacity=".9">
        <path d="M60 120l40 70H20z"/><path d="M300 120l40 70h-80z"/>
      </g>
      <g fill="#c4563c" opacity=".85"><rect x="0" y="360" width="400" height="40"/></g>
      <text x="200" y="230" font-size="130" text-anchor="middle" fill="#f3e6cf"
        font-family="serif" opacity=".92">${esc(ch)}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const RT = { album:'ألبوم', single:'سينجل', ep:'إصدار قصير', compilation:'تجميعة',
               platform_compilation:'قائمة تجميعية', unknown:'غير معروف',
               live:'نسخ لايف وريمكس', ads:'إعلانات', singles:'أغانٍ منفردة' };
  const rtLabel = a => RT[a.release_type] || a.release_type || 'غير معروف';
  const coverOf = a => a.cover ? a.cover : placeholder(a.album);
  const thumbOf = a => a.thumb || coverOf(a);

  /* ---------- filtering ---------- */
  const norm = x => (x || '').toString().toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647').replace(/\s+/g, ' ').trim();

  // Latin typing should find Arabic names: «Shababeek» -> «شبابيك».
  // Both sides collapse to a consonant skeleton so spelling variants meet.
  const ARMAP = {'ا':'a','أ':'a','إ':'a','آ':'a','ب':'b','ت':'t','ة':'h','ث':'t','ج':'g','ح':'h','خ':'k',
    'د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'','غ':'g',
    'ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ى':'a','ئ':'y','ؤ':'w','ء':''};
  function skel(x) {
    const t = (x || '').toString().toLowerCase().split('').map(c => ARMAP[c] !== undefined ? ARMAP[c] : c).join('');
    return t.replace(/[^a-z0-9]/g, '').replace(/[aeiouy3'`]/g, '').replace(/(.)\1+/g, '$1');
  }


  /* ---------- album photos: hover left/right on desktop, swipe on touch ---------- */
  let sheetPhotos = [], sheetIdx = 0, sheetTouch = null;

  function sheetGo(d) {
    if (sheetPhotos.length < 2) return;
    sheetIdx = ((sheetIdx + d) % sheetPhotos.length + sheetPhotos.length) % sheetPhotos.length;
    $('#mCover').src = sheetPhotos[sheetIdx];
    $('#mDots').querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i === sheetIdx));
  }

  function photoSet(el, i) {
    const ph = (el.dataset.photos || '').split('|').filter(Boolean);
    if (ph.length < 2) return false;
    const n = ((i % ph.length) + ph.length) % ph.length;
    el.dataset.pi = n;
    const img = el.querySelector('img');
    if (img && ph[n]) { img.src = ph[n]; }
    el.querySelectorAll('.gdots i').forEach((d, j) => d.classList.toggle('on', j === n));
    return true;
  }

  const zones = new WeakMap();
  let swipe = null;
  function bindPhotos() {
    const grid = $('#grid');
    grid.addEventListener('mousemove', e => {
      const card = e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const z = x < 0.38 ? -1 : x > 0.62 ? 1 : 0;
      if (!z || zones.get(card) === z) return;
      zones.set(card, z);
      photoSet(card, (+card.dataset.pi || 0) + z);
    });
    grid.addEventListener('mouseout', e => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) zones.delete(card);
    });
    grid.addEventListener('touchstart', e => {
      const card = e.target.closest('.card');
      if (card && e.touches[0]) swipe = { card, x: e.touches[0].clientX };
    }, { passive: true });
    grid.addEventListener('touchend', e => {
      if (!swipe) return;
      const x1 = (e.changedTouches[0] || {}).clientX || 0;
      const dx = x1 - swipe.x;
      if (Math.abs(dx) > 26) {
        photoSet(swipe.card, (+swipe.card.dataset.pi || 0) + (dx < 0 ? 1 : -1));
        swipe.moved = true;
        grid.dataset.swiped = '1';
        setTimeout(() => { delete grid.dataset.swiped; }, 350);
      }
      swipe = null;
    }, { passive: true });
  }

  function visible() {
    const q = norm(state.q);
    let list = state.albums.filter(a => {
      if (state.era !== 'all') {
        if (a.year == null) return false;
        if (state.era === 'unknown' ? true : String(a.year).slice(0, 3) + '0' !== state.era) return false;
      }
      if (state.src !== 'all' && !a.tracks.some(t => t[state.src])) return false;
      if (!q) return true;
      const aliases = norm((a.aka || []).join(' '));
      if (norm(a.album).includes(q) || aliases.includes(q) ||
          a.tracks.some(t => norm(t.title + ' ' + t.title_arabic).includes(q))) return true;
      // Latin fallback: compare consonant skeletons
      if (/^[a-z0-9 ]+$/.test(q) && q.replace(/ /g, '').length >= 3) {
        const qs = skel(q);
        if (!qs) return false;
        if (skel(a.album).includes(qs) || qs.includes(skel(a.album))) return true;
        return a.tracks.some(t => skel(t.title_arabic || t.title).includes(qs));
      }
      return false;
    });
    const by = {
      'year-asc': (a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.album.localeCompare(b.album, 'ar'),
      'year-desc': (a, b) => (b.year ?? -1) - (a.year ?? -1) || a.album.localeCompare(b.album, 'ar'),
      'name': (a, b) => a.album.localeCompare(b.album, 'ar'),
      'tracks': (a, b) => b.tracks.length - a.tracks.length
    };
    if (q) {
      /* a search should lead with the album whose own name matches, then the
         ones that only contain a matching song */
      const rank = a => {
        const names = [a.album, ...(a.aka || [])].map(norm);
        if (names.some(n => n === q)) return 0;
        if (names.some(n => n.startsWith(q))) return 1;
        if (names.some(n => n.includes(q))) return 2;
        return a.tracks.some(t => norm(t.title + ' ' + t.title_arabic).includes(q)) ? 3 : 4;
      };
      return list.sort((x, y) => rank(x) - rank(y) || by[state.sort](x, y));
    }
    return list.sort(by[state.sort]);
  }

  /* ---------- render ---------- */
  function renderEras() {
    const decs = [...new Set(state.albums.filter(a => a.year).map(a => String(a.year).slice(0, 3) + '0'))].sort();
    const html = ['<button class="era is-on" data-era="all">كل العقود</button>']
      .concat(decs.map(d => `<button class="era" data-era="${d}">${d}s</button>`))
      .join('');
    $('#eraRow').innerHTML = html;
    $('#eraRow').addEventListener('click', e => {
      const b = e.target.closest('[data-era]'); if (!b) return;
      state.era = b.dataset.era;
      [...$('#eraRow').children].forEach(c => c.classList.toggle('is-on', c === b));
      render();
    });
  }

  function render() {
    const list = visible();
    const tracks = list.reduce((n, a) => n + a.tracks.length, 0);
    $('#resultCount').textContent = `${list.length} ألبوم · ${tracks} أغنية`;
    $('#empty').hidden = list.length > 0;
    $('#grid').innerHTML = list.map(a => {
      const has = k => a.tracks.some(t => t[k]);
      const ph = (a.photos && a.photos.length) ? a.photos : [coverOf(a)];
      return `<button class="card" data-album="${a.id}" data-photos="${esc(ph.join('|'))}" data-pi="0" aria-label="${esc(a.album)}">
        <div class="cover-wrap">
          <img loading="lazy" src="${thumbOf(a)}" alt="غلاف ${esc(a.album)}" width="640" height="640">
          ${a.year ? `<span class="year-badge">${a.year}</span>` : ''}
          ${ph.length > 1 ? `<span class="gdots">${ph.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</span>` : ''}
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(a.album || 'مفردات وأغانٍ منفردة')}</h3>
          <p class="card-sub">
            <span class="pill">${a.tracks.length} أغنية</span>
            ${a.release_type === 'single' ? '<span class="pill">سينجل</span>' : ''}
            ${a.twin_of ? '<span class="pill">نسخة مترجمة</span>' : ''}
            ${a.not_real ? '<span class="pill warn">تجميعة</span>' : ''}
          </p>
          <div class="srcdots" title="المصادر المتاحة">
            <span class="dot ${has('sc') ? 'on sc' : ''}"></span>
            <span class="dot ${has('yt') ? 'on yt' : ''}"></span>
            <span class="dot ${has('dz') ? 'on dz' : ''}"></span>
            <span class="dot ${has('sp') ? 'on sp' : ''}"></span>
          </div>
        </div>
      </button>`;
    }).join('');
  }

  /* ---------- modal ---------- */
  function openAlbum(id) {
    const a = state.albums.find(x => x.id === id);
    if (!a) return;
    state.open = id;
    const srcs = { sc: 0, yt: 0, sp: 0, dz: 0, ap: 0, ag: 0 };
    a.tracks.forEach(t => { ['sc','yt','sp','dz','ap','ag'].forEach(k => { if (t[k]) srcs[k]++; }); });

    const mPh = (a.photos && a.photos.length) ? a.photos : [coverOf(a)];
    sheetPhotos = mPh; sheetIdx = 0;
    bindSheet();
    $('#mCover').src = mPh[0];
    $('#mCover').alt = `غلاف ${a.album}`;
    const dots = $('#mDots');
    if (dots) dots.innerHTML = mPh.length > 1 ? mPh.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('') : '';
    $('#mYear').textContent = a.year ? `صدر ${a.year}` : 'سنة الإصدار غير مؤكدة';
    $('#mTitle').textContent = a.album || 'مفردات وأغانٍ منفردة';
    $('#mSub').textContent = `${a.tracks.length} أغنية · ${a.not_real ? 'قائمة تجميعية وليست إصدارًا أصليًا' : rtLabel(a)}` +
      (a.twin_of ? ` · نسخة بالحروف اللاتينية من «${a.twin_of}»` : '');
    const tl = a.track_links || {};
    const albBar = $('#mAlbumLinks');
    if (albBar) {
      const bits = [];
      if (tl.ag) bits.push(`<a class="alblink" href="${tl.ag}" target="_blank" rel="noopener">الألبوم كامل على Anghami</a>`);
      if (tl.sc) bits.push(`<a class="alblink" href="${tl.sc}" target="_blank" rel="noopener">قائمة التشغيل على SoundCloud</a>`);
      albBar.innerHTML = bits.join('');
      albBar.hidden = !bits.length;
    }
    $('#mBadges').innerHTML = [
      srcs.sc ? `<span class="badge ochre">SoundCloud ${srcs.sc}</span>` : '',
      srcs.yt ? `<span class="badge">YouTube ${srcs.yt}</span>` : '',
      srcs.dz ? `<span class="badge">Deezer ${srcs.dz}</span>` : '',
      srcs.sp ? `<span class="badge">Spotify ${srcs.sp}</span>` : '',
      srcs.ap ? `<span class="badge">Apple ${srcs.ap}</span>` : '',
      srcs.ag ? `<span class="badge">Anghami ${srcs.ag}</span>` : '',
      a.twin_of ? `<span class="badge ochre">نسخة مترجمة من ${esc(a.twin_of)}</span>` : '',
      a.not_real ? `<span class="badge warn">تجميعة غير رسمية</span>` : ''
    ].join('');

    $('#mTracks').innerHTML = a.tracks.map((t, i) => {
      const ss = sources(t);
      const btns = ss.map(s => `<button class="pbtn ${s.k}" data-play="${t.key}" data-kind="${s.k}"` +
        `${s.official ? ' title="قناة رسمية"' : ''}>${s.label}${s.official ? '<span class="tick">·</span>' : ''}</button>`).join('');
      // keep the row clean: one link out when there is a player, one labelled link when there isn't
      const exts = externalLinks(t).filter(l => !ss.some(s => s.label.startsWith(l.label)));
      const ext = btns
        ? (exts.length ? `<a class="pbtn out" href="${exts[0].url}" target="_blank" rel="noopener noreferrer" title="${esc(exts[0].label)}">↗</a>` : '')
        : (exts.length ? `<a class="pbtn out" href="${exts[0].url}" target="_blank" rel="noopener noreferrer">${esc(exts[0].label)} ↗</a>` : '');
      return `<li>
        <span class="tk-num">${i + 1}</span>
        <div class="tk-main">
          <div class="tk-title">${esc(t.title)}</div>
          <div class="tk-sub">
            ${t.provenance === 'soundcloud_discovery' ? '<span>غير مُدرج في الألبومات</span>' : ''}
            ${(t.lyr || t.lsyn) ? '<span>· كلمات متاحة</span>' : ''}
          </div>
        </div>
        <span class="tk-dur">${fmt(t.dur)}</span>
        <div class="play-group">${btns || '<span class="tk-dur">لا مصدر</span>'}${ext}</div>
      </li>`;
    }).join('');

    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#modal .sheet').scrollTop = 0;
    if (location.hash !== '#album/' + id) history.pushState(null, '', '#album/' + id);
  }

  function bindSheet() {
    const img = $('#mCover');
    if (!img || img.dataset.bound) return;
    img.dataset.bound = '1';
    img.addEventListener('click', e => {
      const r = img.getBoundingClientRect();
      sheetGo((e.clientX - r.left) / r.width < 0.5 ? -1 : 1);   // tap the left half for the previous photo
    });
    img.addEventListener('touchstart', e => { if (e.touches[0]) sheetTouch = e.touches[0].clientX; }, { passive: true });
    img.addEventListener('touchend', e => {
      const x1 = (e.changedTouches[0] || {}).clientX || 0;
      if (sheetTouch !== null && Math.abs(x1 - sheetTouch) > 26) sheetGo(x1 < sheetTouch ? 1 : -1);
      sheetTouch = null;
    }, { passive: true });
    $('#mPrev') && $('#mPrev').addEventListener('click', () => sheetGo(-1));
    $('#mNext') && $('#mNext').addEventListener('click', () => sheetGo(1));
  }

  function closeAlbum() {
    $('#modal').hidden = true;
    document.body.style.overflow = '';
    state.open = null;
    if (location.hash.startsWith('#album/')) history.pushState(null, '', location.pathname + location.search);
  }

  /* ---------- lyrics, synced to whatever is playing ---------- */
  const lyr = { lines: [], t: 0, idx: -1, timer: null };

  function parseLRC(src) {
    const out = [];
    (src || '').split(/\r?\n/).forEach(line => {
      const stamps = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      if (!stamps.length) return;
      const text = line.replace(/\[[^\]]*\]/g, '').trim();
      if (!text) return;
      stamps.forEach(s => out.push({ t: (+s[1]) * 60 + (+s[2]), text }));
    });
    return out.sort((a, b) => a.t - b.t);
  }

  function setLyrics(t) {
    clearInterval(lyr.timer); lyr.idx = -1; lyr.t = 0;
    const box = $('#dLyrics'), st = $('#dLyrState');
    if (!box) return;
    const synced = parseLRC(t.lsyn || '');
    if (synced.length) {
      lyr.lines = synced; box.classList.remove('plain');
      box.innerHTML = synced.map((l, i) => `<p data-i="${i}">${esc(l.text)}</p>`).join('');
      if (lyr.real) {
        st.textContent = 'تتقدّم مع التشغيل';
        lyr.timer = setInterval(() => { lyr.t += 0.5; paint(); }, 500);
        paint();
      } else {
        // this player does not report its position: show the words, claim nothing
        box.classList.add('plain'); st.textContent = 'الكلمات كاملة — التزامن غير متاح لهذا المشغّل';
      }
    } else if ((t.lyr || '').trim()) {
      lyr.lines = []; box.classList.add('plain');
      box.innerHTML = t.lyr.split(/\r?\n/).filter(x => x.trim())
        .map(l => `<p>${esc(l)}</p>`).join('');
      st.textContent = 'نص كامل بدون توقيت';
    } else {
      lyr.lines = []; box.classList.remove('plain');
      box.innerHTML = '<p class="lyr-empty">لا توجد كلمات متاحة لهذه الأغنية.</p>';
      st.textContent = '';
    }
    box.scrollTop = 0;
  }

  function paint() {
    if (!lyr.lines.length) return;
    let i = 0;
    while (i < lyr.lines.length && lyr.lines[i].t <= lyr.t + 0.35) i++;
    i = Math.max(0, i - 1);
    if (i === lyr.idx) return;
    lyr.idx = i;
    const box = $('#dLyrics');
    [...box.children].forEach((p, j) => p.classList.toggle('active', j === i));
    const el = box.children[i];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  // YouTube's iframe reports its own position, which keeps the words in step
  window.addEventListener('message', e => {
    if (typeof e.data !== 'string' || !/youtube/.test(e.origin || '')) return;
    try {
      const d = JSON.parse(e.data);
      if (d.event === 'infoDelivery' && d.info && typeof d.info.currentTime === 'number') {
        lyr.t = d.info.currentTime; paint();
      }
    } catch (_) { /* not ours */ }
  });

  /* ---------- player dock ---------- */
  function play(trackKey, kind) {
    const a = state.albums.find(x => x.id === state.open) ||
      state.albums.find(x => x.tracks.some(t => t.key === trackKey));
    if (!a) return;
    const t = a.tracks.find(x => x.key === trackKey);
    if (!t) return;
    const e = embed(t, kind);
    if (!e) return;

    $('#dCover').src = thumbOf(a);
    $('#dTitle').textContent = t.title;
    $('#dSub').textContent = `${a.album || 'مفردات'}${a.year ? ' · ' + a.year : ''} · ${fmt(t.dur)}`;
    $('#dSrc').innerHTML = sources(t).map(s =>
      `<button class="pbtn ${s.k} ${s.k === kind ? 'is-on' : ''}" data-play="${t.key}" data-kind="${s.k}">${s.label}</button>`
    ).join('');
    $('#dFrame').innerHTML = `<iframe class="${e.cls}" src="${e.url}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="مشغّل الصوت"></iframe>`;
    lyr.real = (kind === 'yt');   // only YouTube reports a real playback position
    setLyrics(t);
    $('#dock').hidden = false;
    document.body.style.paddingBottom = ($('#dock').offsetHeight + 12) + 'px';
    const ifr = $('#dFrame iframe');
    if (ifr && e.cls === 'yt') {
      setTimeout(() => {
        try { ifr.contentWindow.postMessage('{"event":"listening","id":"archive","channel":"widget"}', '*'); } catch (_) {}
      }, 900);
    }
  }

  function closeDock() {
    clearInterval(lyr.timer); lyr.lines = []; lyr.idx = -1;
    $('#dock').hidden = true;
    $('#dFrame').innerHTML = '';
    document.body.style.paddingBottom = '';
  }

  /* ---------- wiring ---------- */
  function boot(data) {
    state.albums = data.albums;
    const years = data.albums.map(a => a.year).filter(Boolean);
    $('#sAlbums').textContent = data.albums.length;
    const _fc = $('#footCounts');
    if (_fc) _fc.textContent = `${data.albums.length} ألبومًا و${data.counts.tracks} أغنية`;
    $('#sTracks').textContent = data.counts.tracks;
    $('#sYears').textContent = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '—';
    $('#sCovered').textContent = data.counts.with_cover;

    renderEras();
    render();

    $('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
    document.querySelector('.chips').addEventListener('click', e => {
      const b = e.target.closest('[data-src]'); if (!b) return;
      state.src = b.dataset.src;
      [...document.querySelectorAll('.chip')].forEach(c => c.classList.toggle('is-on', c === b));
      render();
    });

    bindPhotos();
    $('#grid').addEventListener('click', e => {
      if ($('#grid').dataset.swiped) return;
      const card = e.target.closest('[data-album]');
      if (card) openAlbum(card.dataset.album);
    });

    document.addEventListener('click', e => {
      const p = e.target.closest('[data-play]');
      if (p) { e.preventDefault(); play(p.dataset.play, p.dataset.kind); }
      if (e.target.closest('[data-close]')) closeAlbum();
      if (e.target.closest('#dClose')) closeDock();
      const tg = e.target.closest('#dLyrToggle');
      if (tg) {
        const box = $('#dLyrics');
        box.classList.toggle('is-hidden');
        const hidden = box.classList.contains('is-hidden');
        tg.textContent = hidden ? 'إظهار' : 'إخفاء';
        tg.setAttribute('aria-expanded', String(!hidden));
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('#modal').hidden) closeAlbum(); else closeDock(); }
    });

    window.addEventListener('popstate', () => {
      const m = /^#album\/(.+)$/.exec(location.hash);
      if (m) openAlbum(m[1]); else if (!$('#modal').hidden) closeAlbum();
    });
    const m = /^#album\/(.+)$/.exec(location.hash);
    if (m) openAlbum(m[1]);
  }

  // data.js sets window.ARCHIVE so the page also works when opened straight from disk;
  // data.json is the fallback when only the JSON is present.
  if (window.ARCHIVE) {
    boot(window.ARCHIVE);
  } else {
    fetch('data.json')
      .then(r => r.json())
      .then(boot)
      .catch(err => {
        $('#grid').innerHTML = '<p class="empty">تعذّر تحميل البيانات. افتح الصفحة من خلال الاستضافة أو شغّل خادمًا محليًا.</p>';
        console.error(err);
      });
  }
})();
