// Hebreiska för svensktalande – interactive pages (pilot, 13.12.2026).
// No server and no accounts: progress is kept in localStorage, on this device only.
// Exercise types (each is an .ex with a data-id; it gets a star when solved):
//   .find  – tap every target letter in a row of letters (.frow data-target, data-letters)
//   .pick  – read a word, choose its picture (.pq data-ok, data-opts)
//   .match – tap a word, then its picture (.mw / .mp with the same data-k)
//   .type  – write with the on-screen Hebrew keyboard (.ti data-ans, compared without nikud)
//   .syl   – read syllables, tap to check (.sy data-tr)
//   .trace – write with the finger on a canvas over a grey letter; "klar" gives the star
//   .cross – picture crossword (.xw grid, typed with the on-screen keyboard; 27.12.2026)
//   .order – tap the words in the right order to build a sentence (.oq data-ans, .oc; Part D, 28.12.2026)
//   .role  – a dialogue to listen to, or to act: choose a role, the recording plays the other one (.dl data-who; samtal-NN, 29.12.2026)
// The first item of every exercise is a solved example (class demo), as in the printed book.
(function () {
  'use strict';
  const CH = document.body.dataset.ch;
  const key = k => `heb:${CH}:${k}`;
  const get = (k, d) => { try { const v = localStorage.getItem(key(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const plain = s => s.replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim();
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- sound: a recording (data-audio) if there is one, otherwise the device's Hebrew voice ----------
  let voice = null;
  function pickVoice() {
    voice = speechSynthesis.getVoices().find(v => /^(he|iw)\b/i.test(v.lang)) || null;
    document.body.classList.toggle('notts', !voice && needsVoice);
  }
  const needsVoice = $$('[data-say]:not([data-audio])').length > 0; // every button has a recording -> no voice needed
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  else document.body.classList.toggle('notts', needsVoice);
  function say(el) {
    if (el.dataset.audio) { new Audio('audio/' + el.dataset.audio).play(); return; }
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(el.dataset.say || el.textContent);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.75;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  $$('[data-say],[data-audio]').forEach(el => el.addEventListener('click', () => {
    say(el); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }));

  // ---------- stars ----------
  const done = new Set(get('done', []));
  function stars() {
    const all = $$('.ex[data-id]');
    const n = all.filter(e => done.has(e.dataset.id)).length;
    const s = document.getElementById('stars');
    if (s) s.innerHTML = `⭐ ${n} / ${all.length}`;
    if (n === all.length && all.length) document.body.classList.add('alldone');
  }
  function solved(ex) {
    if (!done.has(ex.dataset.id)) { done.add(ex.dataset.id); put('done', [...done]); ex.classList.add('justdone'); }
    ex.classList.add('done'); stars();
  }
  function wrong(b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  const demoTag = () => '<span class="ex1">דֻּגְמָה</span>';

  // ---------- find the letter ----------
  $$('.ex.find').forEach(ex => {
    const st = get('f:' + ex.dataset.id, {});
    const rows = $$('.frow', ex);
    const check = () => {
      if (rows.every(r => $$('.fb', r).every(b => b.dataset.t !== '1' || b.classList.contains('ok')))) solved(ex);
    };
    rows.forEach((row, r) => {
      const t = row.dataset.target, box = row.querySelector('.fl');
      const got = new Set(st[r] || []);
      const first = row.dataset.letters.split(' ').indexOf(t);
      row.dataset.letters.split(' ').forEach((ch, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'fb'; b.textContent = ch; b.dataset.t = ch === t ? '1' : '0';
        if (r === 0 && i === first) { b.classList.add('demo'); got.add(i); }
        if (got.has(i)) b.classList.add('ok');
        b.addEventListener('click', () => {
          if (ch !== t) return wrong(b);
          b.classList.add('ok'); got.add(i); st[r] = [...got]; put('f:' + ex.dataset.id, st); check();
        });
        box.appendChild(b);
      });
    });
    check();
  });

  // ---------- read and choose the picture ----------
  $$('.ex.pick').forEach(ex => {
    const st = new Set(get('p:' + ex.dataset.id, []));
    const qs = $$('.pq', ex);
    const check = () => { if (qs.every((q, i) => i === 0 || st.has(i))) solved(ex); };
    qs.forEach((q, i) => {
      const box = document.createElement('div'); box.className = 'popts';
      q.dataset.opts.split(q.dataset.opts.includes('|') ? '|' : ' ').forEach(o => {   // | when an option has a space (Part B)
        const b = document.createElement('button'); b.type = 'button'; b.className = 'po emo'; b.textContent = o;
        if ((i === 0 || st.has(i)) && o === q.dataset.ok) b.classList.add('ok');
        b.addEventListener('click', () => {
          if (i === 0) return;
          if (o !== q.dataset.ok) return wrong(b);
          b.classList.add('ok'); st.add(i); put('p:' + ex.dataset.id, [...st]); check();
        });
        box.appendChild(b);
      });
      if (i === 0) { q.classList.add('demo'); q.insertAdjacentHTML('afterbegin', demoTag()); }
      q.appendChild(box);
    });
    check();
  });

  // ---------- match word and picture ----------
  $$('.ex.match').forEach(ex => {
    const st = new Set(get('m:' + ex.dataset.id, []));
    const words = $$('.mw', ex), pics = $$('.mp', ex);
    const first = words[0].dataset.k;
    st.add(first);
    let sel = null;
    const paint = () => {
      words.concat(pics).forEach(e => e.classList.toggle('ok', st.has(e.dataset.k)));
      words[0].classList.add('demo');
      pics.find(p => p.dataset.k === first).classList.add('demo');
      if (words.every(w => st.has(w.dataset.k))) solved(ex);
    };
    words.forEach(w => w.addEventListener('click', () => {
      if (st.has(w.dataset.k)) return;
      words.forEach(x => x.classList.remove('sel')); w.classList.add('sel'); sel = w;
    }));
    pics.forEach(p => p.addEventListener('click', () => {
      if (!sel || st.has(p.dataset.k)) return;
      if (p.dataset.k !== sel.dataset.k) return wrong(p);
      st.add(p.dataset.k); sel.classList.remove('sel'); sel = null; put('m:' + ex.dataset.id, [...st]); paint();
    }));
    paint();
  });

  // ---------- syllables: read, then tap to check ----------
  $$('.ex.syl').forEach(ex => {
    const st = new Set(get('s:' + ex.dataset.id, []));
    const ss = $$('.sy', ex);
    ss.forEach((s, i) => {
      s.insertAdjacentHTML('beforeend', `<span class="tr">${s.dataset.tr}</span>`);
      if (i === 0) s.classList.add('demo');
      if (i === 0 || st.has(i)) s.classList.add('shown');
      s.addEventListener('click', () => {
        s.classList.add('shown'); st.add(i); put('s:' + ex.dataset.id, [...st]);
        if (ss.every(x => x.classList.contains('shown'))) solved(ex);
      });
    });
    if (ss.every(x => x.classList.contains('shown'))) solved(ex);
  });

  // ---------- read and tap all the right words (e.g. all the animals) ----------
  $$('.ex.sel').forEach(ex => {
    const st = new Set(get('w:' + ex.dataset.id, []));
    const ws = $$('.sw', ex);
    const first = ws.findIndex(w => w.dataset.ok);
    const check = () => { if (ws.every(w => !w.dataset.ok || w.classList.contains('ok'))) solved(ex); };
    ws.forEach((w, i) => {
      if (i === first) { w.classList.add('demo'); st.add(i); }
      if (st.has(i)) w.classList.add('ok');
      w.addEventListener('click', () => {
        if (!w.dataset.ok) return wrong(w);
        w.classList.add('ok'); st.add(i); put('w:' + ex.dataset.id, [...st]); check();
      });
    });
    check();
  });

  // ---------- order (Part D, 28.12.2026): tap the words in the right order to build the sentence ----------
  // .oq data-ans = the sentence without its end mark (more than one right order with |), data-p = the end mark;
  // .oline = the sentence being built, .obank .oc = the shuffled words. A wrong next word shakes; the right one moves up.
  $$('.ex.order').forEach(ex => {
    const st = new Set(get('o:' + ex.dataset.id, []));
    const qs = $$('.oq', ex);
    const check = () => { if (qs.every((q, i) => i === 0 || st.has(i))) solved(ex); };
    qs.forEach((q, i) => {
      const anss = q.dataset.ans.split('|').map(a => a.split(' '));
      const line = q.querySelector('.oline'), cs = $$('.oc', q), got = [];
      const place = c => {
        const s = document.createElement('span'); s.className = 'ow'; s.textContent = c.textContent;
        line.appendChild(s); c.classList.add('used'); got.push(c.textContent);
      };
      const full = () => anss.some(a => a.length === got.length && a.every((w, j) => w === got[j]));
      const finish = () => { q.classList.add('ok'); line.lastChild.textContent += q.dataset.p || ''; };
      if (i === 0 || st.has(i)) { anss[0].forEach(w => place(cs.find(c => !c.classList.contains('used') && c.textContent === w))); finish(); }
      if (i === 0) { q.classList.add('demo'); q.insertAdjacentHTML('afterbegin', demoTag()); }
      cs.forEach(c => c.addEventListener('click', () => {
        if (i === 0 || c.classList.contains('used') || q.classList.contains('ok')) return;
        const nx = [...got, c.textContent];
        if (!anss.some(a => nx.every((w, j) => a[j] === w))) return wrong(c);
        place(c);
        if (full()) {
          finish(); st.add(i); put('o:' + ex.dataset.id, [...st]); check();
          const sp = q.querySelector('.spk'); if (sp) sp.click();   // hear the whole sentence
        }
      }));
    });
    check();
  });

  // ---------- fill (Part B, 16.12.2026): tap a word, then the cell or the column where it belongs ----------
  $$('.ex.fill').forEach(ex => {
    const st = new Set(get('f:' + ex.dataset.id, []));
    const cs = $$('.fc', ex), zs = $$('.fz', ex);
    let sel = null;
    const put1 = (c, z) => {
      if (z.classList.contains('one')) { z.textContent = c.textContent; z.classList.add('ok'); }
      else { const s = document.createElement('span'); s.className = 'fp'; s.textContent = c.textContent; z.appendChild(s); }
      if (c.classList.contains('demo')) (z.classList.contains('one') ? z : z.lastChild).classList.add('demo');
      c.classList.add('used'); c.classList.remove('sel');
    };
    const free = k => zs.find(z => z.dataset.k === k && !(z.classList.contains('one') && z.classList.contains('ok')));
    const check = () => { if (cs.every(c => c.classList.contains('used'))) solved(ex); };
    cs.forEach((c, i) => {
      if (c.classList.contains('demo') || st.has(i)) { const z = free(c.dataset.k); if (z) put1(c, z); }
      c.addEventListener('click', () => {
        if (c.classList.contains('used')) return;
        cs.forEach(x => x.classList.remove('sel')); c.classList.add('sel'); sel = c;
      });
    });
    zs.forEach(z => z.addEventListener('click', () => {
      if (!sel || (z.classList.contains('one') && z.classList.contains('ok'))) return;
      if (z.dataset.k !== sel.dataset.k) return wrong(z);
      st.add(cs.indexOf(sel)); put('f:' + ex.dataset.id, [...st]); put1(sel, z); sel = null; check();
    }));
    check();
  });

  // ---------- writing with the finger ----------
  $$('.ex.trace').forEach(ex => {
    $$('.tbox', ex).forEach(box => {
      const cv = box.querySelector('canvas'), cx = cv.getContext('2d');
      const fit = () => {
        const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
        cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0);
        cx.lineWidth = 7; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = '#1F4E99';
      };
      fit(); window.addEventListener('resize', fit);
      let down = false;
      const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); cx.beginPath(); cx.moveTo(...pt(e)); });
      cv.addEventListener('pointermove', e => { if (down) { cx.lineTo(...pt(e)); cx.stroke(); } });
      ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { down = false; }));
      box.querySelector('.clr').addEventListener('click', () => cx.clearRect(0, 0, cv.width, cv.height));
    });
    ex.querySelector('.klar').addEventListener('click', () => solved(ex));
  });

  // ---------- on-screen Hebrew keyboard (Israeli layout) ----------
  const ROWS = ['ק ר א ט ו ן ם פ', 'ש ד ג כ ע י ח ל ך ף', 'ז ס ב ה נ מ צ ת ץ'];
  let field = null;
  const kb = document.createElement('div');
  kb.className = 'kb'; kb.setAttribute('dir', 'rtl');
  kb.innerHTML = ROWS.map(r => '<div class="kr">' + r.split(' ').map(c => `<button type="button" class="k">${c}</button>`).join('') + '</div>').join('')
    + '<div class="kr"><button type="button" class="k wide" data-f="ok">✓ סִיַּמְתִּי</button><button type="button" class="k wide" data-f="sp">רֶוַח</button><button type="button" class="k" data-f="bs">⌫</button></div>';
  document.body.appendChild(kb);
  // a crossword grid is a field too: it has its own key handler (_key) and is told when it loses the keyboard (_off)
  const show = f => {
    if (field && field !== f && field._off) field._off();
    $$('.tin.on,.namefield.on,.xw.on').forEach(x => x.classList.remove('on')); field = f;
    if (f) { f.classList.add('on'); kb.classList.add('open'); if (!f._key) setTimeout(() => f.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); }
    else kb.classList.remove('open');
  };
  kb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !field) return;
    const f = b.dataset.f;
    if (f === 'ok') return show(null);
    if (field._key) return field._key(f === 'bs' ? 'bs' : f === 'sp' ? ' ' : b.textContent);
    let v = field.dataset.v || '';
    v = f === 'bs' ? v.slice(0, -1) : v + (f === 'sp' ? ' ' : b.textContent);
    field.dataset.v = v; field.textContent = v; field.dispatchEvent(new Event('typed'));
  });
  document.addEventListener('click', e => { if (!e.target.closest('.kb,.tin,.namefield,.xw')) show(null); });
  // a computer with a Hebrew keyboard can type into the crossword as well
  document.addEventListener('keydown', e => {
    if (!field || !field._key || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); field._key('bs'); }
    else if (/^[א-ת]$/.test(e.key)) { e.preventDefault(); field._key(e.key); }
    else if (e.key === 'Escape') show(null);
  });

  // typing exercises: each .ti has a .tin field; the answer is compared without nikud and spaces at the ends
  $$('.ex.type').forEach(ex => {
    const st = get('t:' + ex.dataset.id, {});
    const items = $$('.ti', ex);
    const check = () => { if (items.every(t => t.classList.contains('ok'))) solved(ex); };
    items.forEach((t, i) => {
      const f = t.querySelector('.tin');
      const anss = t.dataset.ans.split('|').map(plain);   // 16.12.2026: data-ans="חיטה|חטה" – more than one right spelling
      const test = () => t.classList.toggle('ok', anss.includes(plain(f.dataset.v || '')));
      if (i === 0) { f.dataset.v = anss[0]; t.classList.add('demo'); t.insertAdjacentHTML('afterbegin', demoTag()); }
      else { f.dataset.v = st[i] || ''; f.addEventListener('click', () => show(f)); }
      f.textContent = f.dataset.v;
      f.addEventListener('typed', () => { st[i] = f.dataset.v; put('t:' + ex.dataset.id, st); test(); check(); });
      test();
    });
    check();
  });

  // ---------- picture crossword (27.12.2026) ----------
  // .xw = the grid (--n columns, right to left), data-words = [[cell index, …], …] in clue order, data-demo = the solved word.
  // .xq data-w = a clue (picture + arrow), .xl data-a = a letter cell (answer without final letters), .xb = nothing.
  // Tap a picture or a cell: its word turns yellow; type with the on-screen keyboard. A right word turns green and stays.
  // Final letters count as the ordinary ones; a letter is shown final only in the last cell of every word it belongs to.
  const SOF = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' };
  const unsof = c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c] || c);
  $$('.ex.cross').forEach(ex => {
    const g = ex.querySelector('.xw'), cs = [...g.children], qs = $$('.xq', g);
    const W = JSON.parse(g.dataset.words), demo = +g.dataset.demo;
    const of = {}; W.forEach((w, k) => w.forEach(i => (of[i] = of[i] || []).push(k)));
    const val = {};
    const saved = get('x:' + ex.dataset.id, {});
    Object.keys(saved).forEach(i => { if (of[i]) val[i] = saved[i]; });
    W[demo].forEach(i => { val[i] = cs[i].dataset.a; cs[i].classList.add('demo'); });
    const right = k => W[k].every(i => val[i] === cs[i].dataset.a);
    const locked = i => of[i].some(k => k === demo || right(k));
    const fin = i => of[i].every(k => W[k][W[k].length - 1] === i);
    let cur = -1, pos = -1;
    const paint = () => {
      const ok = W.map((w, k) => right(k)), full = W.map(w => w.every(i => val[i]));
      cs.forEach((c, i) => {
        if (!of[i]) return;
        const v = val[i] || '';
        c.textContent = v && fin(i) && SOF[v] ? SOF[v] : v;
        const good = of[i].some(k => ok[k]);
        c.classList.toggle('ok', good);
        c.classList.toggle('bad', !good && of[i].some(k => full[k] && !ok[k]));
        c.classList.toggle('hl', cur >= 0 && W[cur].includes(i));
        c.classList.toggle('cur', i === pos);
      });
      qs.forEach(q => q.classList.toggle('hl', +q.dataset.w === cur));
      if (ok.every(Boolean)) solved(ex);
    };
    const keep = () => {
      const o = {}; Object.keys(val).forEach(i => { if (!W[demo].includes(+i)) o[i] = val[i]; });
      put('x:' + ex.dataset.id, o);
    };
    const inView = () => setTimeout(() => {   // keep the cell above the keyboard
      const r = cs[pos].getBoundingClientRect(), low = innerHeight - kb.offsetHeight - 8;
      if (r.bottom > low) scrollBy({ top: r.bottom - low, behavior: 'smooth' });
      else if (r.top < 70) scrollBy({ top: r.top - 70, behavior: 'smooth' });
    }, 60);
    const pick = (k, i) => { cur = k; pos = i; show(g); paint(); inView(); };
    g._off = () => { cur = pos = -1; paint(); };
    g._key = ch => {
      if (cur < 0) return;
      const w = W[cur], p = w.indexOf(pos);
      // one cell at a time: a letter that is already fixed (the example or a right word) is just passed over,
      // so a child can type the whole word from its first letter
      if (ch === 'bs') {
        if (val[pos] && !locked(pos)) delete val[pos];
        else if (p > 0) { pos = w[p - 1]; if (!locked(pos)) delete val[pos]; }
      } else if (ch !== ' ') {
        if (!locked(pos)) val[pos] = unsof(ch);
        if (p < w.length - 1) pos = w[p + 1];
      }
      keep(); paint();
    };
    g.addEventListener('click', e => {
      const c = e.target.closest('.xl,.xq'); if (!c) return;
      if (c.classList.contains('xq')) {
        const k = +c.dataset.w;
        return pick(k, W[k][0]);
      }
      const i = cs.indexOf(c), ks = of[i];
      let k = ks.includes(cur) ? cur : ks[0];
      if (i === pos && ks.length > 1) k = ks[(ks.indexOf(cur) + 1) % ks.length];   // tap again: the other direction
      pick(k, i);
    });
    // the solved example, under the grid: its picture = its word
    const dq = qs.find(q => +q.dataset.w === demo).cloneNode(true);
    dq.querySelector('.xa').remove(); dq.className = 'xdq';
    const dm = document.createElement('div'); dm.className = 'xdm';
    dm.innerHTML = demoTag(); dm.appendChild(dq);
    dm.insertAdjacentHTML('beforeend', ' = ' + W[demo].map((i, j, w) => j === w.length - 1 && SOF[val[i]] ? SOF[val[i]] : val[i]).join(''));
    g.after(dm);
    paint();
  });

  // my name: saved for the whole book (heb:name), shown wherever there is a .myname
  const nameKey = 'heb:name';
  const myName = () => { try { return localStorage.getItem(nameKey) || ''; } catch (e) { return ''; } };
  const showName = () => $$('.myname').forEach(s => { s.textContent = myName() || '…'; });
  $$('.namefield').forEach(f => {
    f.dataset.v = myName(); f.textContent = f.dataset.v;
    f.addEventListener('click', () => show(f));
    f.addEventListener('typed', () => {
      try { localStorage.setItem(nameKey, f.dataset.v); } catch (e) { /* ignore */ }
      showName();
      const ex = f.closest('.ex'); if (ex && plain(f.dataset.v).length > 1) solved(ex);
    });
  });
  showName();

  // inside an embedded viewer (e.g. a claude.ai artifact) there is no PDF and no download
  // PDF link: hidden inside an artifact (no downloads) and when the PDF is not on the server (public site without PDFs)
  $$('.pdflink').forEach(l => {
    const hide = () => { l.style.display = 'none'; };
    if (window.self !== window.top) return hide();
    fetch(l.href, { method: 'HEAD' }).then(r => { if (!r.ok) hide(); }).catch(hide);
  });

  // ---------- end of the chapter: "home" and "next chapter" (the next one only if it exists yet) ----------
  const cm = location.pathname.match(/(kapitel|hag|samtal)-(\d+)\.html$/);
  const foot = document.querySelector('.foot');
  if (cm && foot) {
    // 16.12.2026: each part has its own page (Del A = index.html, Del B = del-b.html); after chapter 12 comes the title page of Part B
    // 16.12.2026: Part C (holidays) has its own numbering 1–13 in hag-NN.html, home del-c.html
    const hag = cm[1] !== 'kapitel', n = +cm[2] + 1, nf = `${cm[1]}-${String(n).padStart(2, '0')}.html`;
    // 28.12.2026: the sentences part (”חלק ג׳” on the site; the holidays are ”חגים”) goes on from chapter 31, home del-d.html;
    // after the appendix (30) comes its title page
    const home = cm[1] === 'samtal' ? 'del-f.html' : hag ? 'del-c.html' : n > 46 ? 'del-e.html' : n > 31 ? 'del-d.html' : n > 13 ? 'del-b.html' : 'index.html';
    const nav = document.createElement('nav');
    nav.className = 'chnav';
    nav.innerHTML = `<a href="${home}"><span>⌂ בַּיִת</span><span class="sv">Hem – alla kapitel</span></a>` +
      (n === 13 && !hag ? `<a class="next" href="del-b.html"><span>לְחֵלֶק ב׳ ←</span><span class="sv">Till del B</span></a>`
        : n === 31 && !hag ? `<a class="next" href="del-d.html"><span>לְחֵלֶק ג׳ ←</span><span class="sv">Till del C</span></a>`
        : n === 46 && !hag ? `<a class="next" href="del-e.html"><span>לְחֵלֶק ד׳ ←</span><span class="sv">Till del D</span></a>`   // 29.12.2026
        : n === 76 && !hag ? `<a class="next" href="del-f.html"><span>לַשִּׂיחוֹנִים ←</span><span class="sv">Till samtalen</span></a>`
        : `<a class="next" href="${nf}" hidden><span>לַפֶּרֶק הַבָּא ←</span><span class="sv">Nästa kapitel (${n})</span></a>`);
    foot.before(nav);
    const next = nav.querySelector('.next[hidden]');
    if (next) fetch(nf, { method: 'HEAD' }).then(r => { if (r.ok) next.hidden = false; }).catch(() => {});
  }

  // ---------- "Jag kan" ----------
  const jk = get('jk', {});
  $$('.jk input').forEach((c, i) => {
    c.checked = !!jk[i];
    c.addEventListener('change', () => { jk[i] = c.checked; put('jk', jk); });
  });

  // ---------- a dialogue: listen to all of it, or play one of the roles against the recording ----------
  $$('.ex.role').forEach(ex => {
    const ls = $$('.dl', ex), roles = [...new Set(ls.map(l => l.dataset.who))];
    let run = 0, audio = null;
    const bar = document.createElement('div'); bar.className = 'rbar';
    const btn = (he, sv, cls, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = cls;
      b.innerHTML = `<span>${he}</span><span class="sv">${sv}</span>`; b.addEventListener('click', () => fn(b)); bar.appendChild(b); return b;
    };
    const stop = () => {
      run++; if (audio) audio.pause();
      ls.forEach(l => l.classList.remove('now', 'mine')); $$('.rnext', ex).forEach(b => b.remove()); $$('.rb', bar).forEach(b => b.classList.remove('on'));
    };
    const speak = l => new Promise(res => {
      const src = l.querySelector('[data-audio]'); if (!src) return setTimeout(res, 1500);
      audio = new Audio('audio/' + src.dataset.audio);
      audio.onended = audio.onerror = res; audio.play().catch(res);
    });
    const start = async (me, b) => {
      const was = b.classList.contains('on'); stop(); if (was) return;      // a second tap stops
      const id = run; b.classList.add('on');
      ls.forEach(l => l.classList.toggle('mine', l.dataset.who === me));
      for (const l of ls) {
        ls.forEach(x => x.classList.toggle('now', x === l));
        const r = l.getBoundingClientRect();
        if (r.top < 90 || r.bottom > innerHeight - 90) l.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (l.dataset.who === me) await new Promise(res => {
          const n = document.createElement('button'); n.type = 'button'; n.className = 'rnext';
          n.innerHTML = '🗣️ <span>אָמַרְתִּי!</span> <span class="sv">Jag har sagt det – vidare</span>';
          n.addEventListener('click', () => { n.remove(); res(); }); l.appendChild(n);
        });
        else await speak(l);
        if (id !== run) return;
      }
      stop(); if (me) solved(ex);
    };
    btn('🔊 הַקְשִׁיבוּ לַכֹּל', 'Lyssna på allt', 'rb', b => start(null, b));
    roles.forEach(w => btn(`🎭 אֲנִי ${w}`, 'Jag spelar den här rollen', 'rb', b => start(w, b)));
    btn('🙈 בְּלִי שְׁוֵדִית', 'Dölj svenskan', 'rt', b => b.classList.toggle('on', ex.classList.toggle('nosv')));
    btn('🧠 בְּלִי לְהִסְתַּכֵּל', 'Dölj min text', 'rt', b => b.classList.toggle('on', ex.classList.toggle('blind')));
    ex.querySelector('.dlg').before(bar);
    if (done.has(ex.dataset.id)) ex.classList.add('done');
  });

  // ---------- start again ----------
  const reset = document.getElementById('reset');
  // two taps instead of confirm() (confirm does not work inside an embedded page)
  let armed = 0;
  if (reset) reset.addEventListener('click', () => {
    if (Date.now() - armed > 4000) { armed = Date.now(); reset.dataset.t = reset.dataset.t || reset.textContent; reset.textContent = 'Tryck igen för att radera alla svar i kapitlet'; setTimeout(() => { reset.textContent = reset.dataset.t; }, 4000); return; }
    Object.keys(localStorage).filter(k => k.startsWith(`heb:${CH}:`)).forEach(k => localStorage.removeItem(k));
    location.reload();
  });

  $$('.ex.done').forEach(e => e.classList.remove('justdone'));
  stars();
})();
