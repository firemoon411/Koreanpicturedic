/* 韩日双语单词本 —— 纯前端，无需构建。数据见 data/words.js */
(function () {
  'use strict';

  const V = window.VOCAB;
  const WORDS = V.words;
  const BY_ID = new Map(WORDS.map(w => [w.id, w]));
  const SUBS = V.subs;
  const CATS = V.cats;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mainPart = s => String(s).split(/\s*[（(]/)[0].trim();

  /* ---------------- 存储 ---------------- */
  const KEY_SRS = 'kjvocab.srs.v1';
  const KEY_UI = 'kjvocab.ui.v1';
  const KEY_LOG = 'kjvocab.log.v1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let srs = load(KEY_SRS, {});
  let log = load(KEY_LOG, {});   // { day: reviewsCount }
  const ui = Object.assign({ sub: 0, idx: 0, mode: 'card', onlyCognate: false }, load(KEY_UI, {}));
  const saveUI = () => save(KEY_UI, { sub: ui.sub, idx: ui.idx, mode: ui.mode, onlyCognate: ui.onlyCognate });

  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  /* 简化版 SM-2：q = 1 重来 / 3 困难 / 4 良好 / 5 简单 */
  function review(id, q) {
    const c = srs[id] || { ef: 2.5, iv: 0, reps: 0, lapses: 0, due: today() };
    if (q < 3) {
      c.reps = 0; c.iv = 0; c.lapses++; c.due = today();
    } else {
      c.reps++;
      if (c.reps === 1) c.iv = q === 5 ? 3 : 1;
      else if (c.reps === 2) c.iv = q === 3 ? 3 : (q === 5 ? 7 : 4);
      else c.iv = Math.max(1, Math.round(c.iv * (q === 3 ? 1.2 : c.ef) * (q === 5 ? 1.3 : 1)));
      c.due = today() + c.iv;
    }
    c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    c.last = today();
    srs[id] = c;
    save(KEY_SRS, srs);
    const d = today();
    log[d] = (log[d] || 0) + 1;
    save(KEY_LOG, log);
    updateBadge();
  }
  function addToDeck(ids) {
    let n = 0;
    ids.forEach(id => { if (!srs[id]) { srs[id] = { ef: 2.5, iv: 0, reps: 0, lapses: 0, due: today() }; n++; } });
    save(KEY_SRS, srs);
    updateBadge();
    return n;
  }
  const dueIds = () => Object.keys(srs).map(Number).filter(id => BY_ID.has(id) && srs[id].due <= today());
  function updateBadge() {
    const n = dueIds().length;
    const b = $('#dueBadge');
    b.hidden = n === 0; b.textContent = n;
    $('#dueCount').textContent = n;
  }

  /* ---------------- 朗读 ---------------- */
  let voices = [];
  const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function speak(text, lang) {
    if (!window.speechSynthesis) { alertOnce('当前浏览器不支持语音朗读'); return; }
    const t = String(text).replace(/[()（）/]/g, ' ').replace(/\s+/g, ' ').trim();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = lang;
    const v = voices.find(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = 0.85;
    speechSynthesis.speak(u);
  }
  let alerted = false;
  function alertOnce(m) { if (!alerted) { alerted = true; console.warn(m); } }
  const sayKo = w => speak(w.ko, 'ko-KR');
  const sayJa = w => speak(w.jk || w.ja, 'ja-JP');

  /* ---------------- 视图切换 ---------------- */
  function show(view) {
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    if (view === 'stats') renderStats();
    if (view === 'practice') { updateBadge(); $('#curSecName').textContent = SUBS[ui.sub].zh; }
    window.scrollTo(0, 0);
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.view)));

  /* ---------------- 学习：目录 ---------------- */
  const subWords = sid => WORDS.filter(w => w.s === sid);
  function renderCats() {
    const box = $('#catList');
    box.innerHTML = CATS.map(c => {
      const subs = SUBS.filter(s => s.cat === c.id);
      const total = subs.reduce((n, s) => n + subWords(s.id).length, 0);
      const open = SUBS[ui.sub].cat === c.id;
      return `<div class="cat ${open ? '' : 'collapsed'}" data-cat="${c.id}">
        <div class="cat-head"><span>${c.id}. ${esc(c.zh)} <span class="ko">${esc(c.ko)}</span></span><small>${total}</small></div>
        <div class="subs">${subs.map(s => {
          const ws = subWords(s.id); const learned = ws.filter(w => srs[w.id]).length;
          return `<div class="sub ${s.id === ui.sub ? 'active' : ''}" data-sub="${s.id}"><span>${esc(s.zh)} <span class="ko">${esc(s.ko)}</span></span><span class="cnt">${learned}/${ws.length}</span></div>`;
        }).join('')}</div></div>`;
    }).join('');
  }
  $('#catList').addEventListener('click', e => {
    const sub = e.target.closest('.sub');
    if (sub) { ui.sub = +sub.dataset.sub; ui.idx = 0; $('#search').value = ''; saveUI(); renderCats(); renderLearn(); $('#sidebar').classList.remove('open'); return; }
    const head = e.target.closest('.cat-head');
    if (head) head.parentElement.classList.toggle('collapsed');
  });
  $('#toggleSidebar').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  /* ---------------- 学习：当前列表 ---------------- */
  function currentList() {
    const q = $('#search').value.trim().toLowerCase();
    let ws;
    if (q) {
      ws = WORDS.filter(w => [w.ko, w.rr, w.en, w.zh, w.ja, w.jk, w.jr, w.hanja].some(f => f && f.toLowerCase().includes(q)));
    } else {
      ws = subWords(ui.sub);
    }
    if (ui.onlyCognate) ws = ws.filter(w => w.tags.includes('韩日同源'));
    return ws;
  }
  $('#search').addEventListener('input', () => { ui.idx = 0; renderLearn(); });
  $('#onlyCognate').checked = ui.onlyCognate;
  $('#onlyCognate').addEventListener('change', e => { ui.onlyCognate = e.target.checked; ui.idx = 0; saveUI(); renderLearn(); });

  const TAG_CLS = { '汉字词': 't-hj', '韩日同源': 't-kj', '中韩同源': 't-kz', '外来语': 't-gr', '固有词': 't-na', '混合词': 't-mx' };
  const tagsHTML = w => w.tags.map(t => `<span class="tag ${TAG_CLS[t] || ''}">${esc(t)}</span>`).join('');
  function etyHTML(w) {
    let s = esc(w.ety);
    if (w.hanja) s = s.replace(esc(w.hanja), `<b>${esc(w.hanja)}</b>`);
    return s;
  }
  function jaHTML(w, big) {
    return `<span class="${big ? 'big-ja' : ''} ja">${esc(w.ja)}</span>` +
      (w.jk ? ` <span class="kana ja">【${esc(w.jk)}】</span>` : '') +
      ` <span class="roma">${esc(w.jr)}</span>`;
  }
  function cardHTML(w) {
    const sub = SUBS[w.s];
    const inDeck = srs[w.id];
    return `<div class="pic">${w.em}<small>${esc(sub.zh)}</small></div>
    <div class="body">
      <div class="lang-row"><span class="lang-label">韩语</span><span class="big-ko ko">${esc(w.ko)}</span><button class="say" data-say="ko" title="朗读韩语">🔊</button><span class="roma">${esc(w.rr)}</span></div>
      <div class="lang-row"><span class="lang-label">日语</span>${jaHTML(w, true)}<button class="say" data-say="ja" title="朗读日语">🔊</button></div>
      <div class="lang-row"><span class="lang-label">中文</span><span class="mid-zh zh">${esc(w.zh)}</span></div>
      <div class="lang-row"><span class="lang-label">英语</span><span class="mid-en en">${esc(w.en)}</span></div>
      <div class="tags">${tagsHTML(w)}</div>
      <div class="ety">💡 ${etyHTML(w)}</div>
      <div class="page-ref">原书第 ${w.p} 页 · ${esc(CATS[sub.cat - 1].zh)} › ${esc(sub.zh)} ${inDeck ? '<span class="in-deck">· ✔ 已在复习计划中</span>' : ''}</div>
    </div>`;
  }

  function renderLearn() {
    const ws = currentList();
    const q = $('#search').value.trim();
    const sub = SUBS[ui.sub];
    $('#sectionTitle').innerHTML = q ? `搜索「${esc(q)}」<small>${ws.length} 个结果</small>`
      : `${esc(sub.zh)} <span class="ko">${esc(sub.ko)}</span><small>${esc(sub.en)} · ${ws.length} 词</small>`;
    $$('.seg').forEach(b => b.classList.toggle('active', b.dataset.mode === ui.mode));
    $('#cardMode').hidden = ui.mode !== 'card';
    $('#listMode').hidden = ui.mode !== 'list';
    if (!ws.length) {
      $('#card').innerHTML = '<p class="muted">没有符合条件的单词。</p>';
      $('#wordTable').innerHTML = '';
      $('#cardPos').textContent = '';
      return;
    }
    if (ui.idx >= ws.length) ui.idx = 0;
    if (ui.mode === 'card') {
      const w = ws[ui.idx];
      $('#card').innerHTML = cardHTML(w);
      $('#card').dataset.id = w.id;
      $('#cardPos').textContent = `${ui.idx + 1} / ${ws.length}`;
      $('#addOne').textContent = srs[w.id] ? '✔ 已加入复习' : '＋ 加入复习';
      $('#addOne').disabled = !!srs[w.id];
    } else {
      $('#wordTable').innerHTML = `<tr><th></th><th>韩语</th><th>日语</th><th>中文</th><th class="hide-sm">英语</th><th class="hide-sm">标签</th></tr>` +
        ws.map((w, i) => `<tr data-i="${i}"><td class="em">${w.em}</td>
          <td><span class="ko">${esc(w.ko)}</span><span class="roma">${esc(w.rr)}</span></td>
          <td><span class="ja">${esc(w.ja)}</span><span class="roma">${esc(w.jk ? w.jk + ' · ' : '')}${esc(w.jr)}</span></td>
          <td class="zh">${esc(w.zh)}</td><td class="hide-sm en">${esc(w.en)}</td><td class="hide-sm">${tagsHTML(w)}</td></tr>`).join('');
    }
    saveUI();
  }
  $('#wordTable').addEventListener('click', e => {
    const tr = e.target.closest('tr[data-i]');
    if (tr) { ui.idx = +tr.dataset.i; ui.mode = 'card'; renderLearn(); }
  });
  $$('.seg').forEach(b => b.addEventListener('click', () => { ui.mode = b.dataset.mode; renderLearn(); }));
  const step = d => { const n = currentList().length; if (n) { ui.idx = (ui.idx + d + n) % n; renderLearn(); } };
  $('#prevBtn').addEventListener('click', () => step(-1));
  $('#nextBtn').addEventListener('click', () => step(1));
  $('#card').addEventListener('click', e => {
    const b = e.target.closest('[data-say]');
    if (!b) return;
    const w = BY_ID.get(+$('#card').dataset.id);
    b.dataset.say === 'ko' ? sayKo(w) : sayJa(w);
  });
  $('#addOne').addEventListener('click', () => { addToDeck([+$('#card').dataset.id]); renderLearn(); renderCats(); });
  const addSection = () => {
    const n = addToDeck(currentList().map(w => w.id));
    renderLearn(); renderCats();
    toast(n ? `已加入 ${n} 个单词到复习计划` : '这些单词都已在复习计划中');
  };
  $('#addSection').addEventListener('click', addSection);
  $('#addSection2').addEventListener('click', addSection);

  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea')) return;
    if (!$('#view-learn').classList.contains('active') || ui.mode !== 'card') return;
    const w = BY_ID.get(+$('#card').dataset.id);
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === ' ' && w) { e.preventDefault(); sayKo(w); }
    else if ((e.key === 'j' || e.key === 'J') && w) sayJa(w);
    else if ((e.key === 'a' || e.key === 'A') && w) $('#addOne').click();
  });

  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t);
      Object.assign(t.style, { position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', background: '#2b2620', color: '#fff', padding: '10px 18px', borderRadius: '10px', zIndex: 99, transition: 'opacity .3s' }); }
    t.textContent = msg; t.style.opacity = 1;
    clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = 0; }, 1800);
  }

  /* ---------------- 练习 ---------------- */
  const QTYPE_NAME = { flash: '闪卡', choice: '四选一', listen: '听音选词', type: '拼写' };
  const LANG_NAME = { ko: '韩语', ja: '日语', zh: '中文' };
  let quiz = null;

  function pickDir(d) {
    if (d === 'rand') d = ['zh-ko', 'ko-zh', 'zh-ja', 'ja-zh', 'ko-ja'][Math.floor(Math.random() * 5)];
    if (d === 'ko-ja') d = Math.random() < 0.5 ? 'ko-ja' : 'ja-ko';
    const [from, to] = d.split('-');
    return { from, to };
  }
  function startPractice() {
    const scope = document.querySelector('input[name=scope]:checked').value;
    const qtype = document.querySelector('input[name=qtype]:checked').value;
    const dir = document.querySelector('input[name=dir]:checked').value;
    let ids = [];
    if (scope === 'due') ids = shuffle(dueIds()).slice(0, 100);
    else if (scope === 'new') {
      const n = Math.max(1, +$('#newN').value || 10);
      let pool = subWords(ui.sub).filter(w => !srs[w.id]);
      if (pool.length < n) pool = pool.concat(WORDS.filter(w => w.c === SUBS[ui.sub].cat && w.s !== ui.sub && !srs[w.id]));
      ids = pool.slice(0, n).map(w => w.id);
    } else if (scope === 'all') ids = shuffle(Object.keys(srs).map(Number).filter(id => BY_ID.has(id))).slice(0, Math.max(1, +$('#allN').value || 20));
    else ids = shuffle(subWords(ui.sub).map(w => w.id));
    if (!ids.length) {
      $('#setupMsg').textContent = scope === 'due' ? '🎉 今天没有需要复习的单词了！可以去「学习」页把新单词加入复习，或选择「学新词」。'
        : scope === 'all' ? '还没有已学单词，先去「学习」页加入一些吧。' : '这个章节的单词都已经学过了，换个章节试试。';
      return;
    }
    $('#setupMsg').textContent = '';
    const items = ids.map(id => ({ id, qtype: qtype === 'mix' ? ['flash', 'choice', 'listen', 'type'][Math.floor(Math.random() * 4)] : qtype, ...pickDir(dir), retry: false }));
    quiz = { items, pos: 0, right: 0, wrongIds: new Set(), scope, total: items.length };
    $('#practiceSetup').hidden = true; $('#quizResult').hidden = true; $('#quiz').hidden = false;
    renderQ();
  }
  $('#startPractice').addEventListener('click', startPractice);
  $('#quitQuiz').addEventListener('click', finishQuiz);

  function promptHTML(w, lang, withRoma) {
    if (lang === 'ko') return `<div class="q-prompt ko">${esc(w.ko)}</div>${withRoma ? `<div class="q-sub">${esc(w.rr)}</div>` : ''}`;
    if (lang === 'ja') return `<div class="q-prompt ja">${esc(w.ja)}</div><div class="q-sub">${w.jk ? esc(w.jk) + ' · ' : ''}${esc(w.jr)}</div>`;
    return `<div class="q-prompt zh">${esc(w.zh)}</div><div class="q-sub en">${esc(w.en)}</div>`;
  }
  function answerHTML(w) {
    return `<div class="answer card" style="display:block;min-height:0">${cardHTML(w).replace('<div class="pic">', '<div class="pic" style="display:none">')}</div>`;
  }
  function optLabel(w, lang) {
    if (lang === 'ko') return `<span class="ko">${esc(w.ko)}</span><small>${esc(w.rr)}</small>`;
    if (lang === 'ja') return `<span class="ja">${esc(w.ja)}</span><small>${esc(w.jk || w.jr)}</small>`;
    return `<span class="zh">${esc(w.zh)}</span>`;
  }
  function distractors(w, lang, n) {
    const key = x => lang === 'ko' ? x.ko : lang === 'ja' ? x.ja : x.zh;
    const seen = new Set([key(w)]);
    const out = [];
    const pools = [WORDS.filter(x => x.s === w.s), WORDS.filter(x => x.c === w.c), WORDS];
    for (const pool of pools) {
      for (const x of shuffle(pool.slice())) {
        if (out.length >= n) break;
        if (!seen.has(key(x))) { seen.add(key(x)); out.push(x); }
      }
      if (out.length >= n) break;
    }
    return out;
  }

  function renderQ() {
    if (quiz.pos >= quiz.items.length) return finishQuiz();
    const it = quiz.items[quiz.pos];
    const w = BY_ID.get(it.id);
    $('#quizPos').textContent = `${quiz.pos + 1} / ${quiz.items.length}`;
    $('#quizBar').style.width = (quiz.pos / quiz.items.length * 100) + '%';
    const box = $('#quizCard');
    const head = `<div class="q-type">${QTYPE_NAME[it.qtype]} · ${LANG_NAME[it.from]} → ${LANG_NAME[it.to]}${it.retry ? ' · 再来一次' : ''}</div>`;
    const audioLang = (it.from === 'ja' || it.to === 'ja') ? 'ja' : 'ko';
    const sayIt = () => audioLang === 'ja' ? sayJa(w) : sayKo(w);

    if (it.qtype === 'flash') {
      box.innerHTML = head + `<div class="q-emoji">${w.em}</div>` + promptHTML(w, it.from, it.from === 'ko') +
        `<p class="muted">想一想它的${LANG_NAME[it.to]}是什么？</p><button class="btn primary big" id="reveal">显示答案</button>`;
      if (it.from !== 'zh') sayIt();
      $('#reveal').onclick = () => {
        box.innerHTML = head + answerHTML(w) +
          `<div class="grade">
            <button class="btn" data-q="1" style="color:var(--bad)">重来<small>没想起来</small></button>
            <button class="btn" data-q="3">困难<small>想了很久</small></button>
            <button class="btn" data-q="4" style="color:var(--good)">良好<small>想起来了</small></button>
            <button class="btn" data-q="5">简单<small>脱口而出</small></button></div>`;
        bindSay(box, w);
        if (it.to !== 'zh') sayIt();
        box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => grade(it, +b.dataset.q));
      };
      return;
    }

    if (it.qtype === 'choice' || it.qtype === 'listen') {
      const ansLang = it.qtype === 'listen' ? 'zh' : it.to;
      const opts = shuffle([w, ...distractors(w, ansLang, 3)]);
      const prompt = it.qtype === 'listen'
        ? `<div class="q-emoji">🎧</div><button class="btn primary big" id="replay">🔊 再听一遍</button><p class="muted">听${LANG_NAME[audioLang]}，选出意思</p>`
        : `<div class="q-emoji">${w.em}</div>` + promptHTML(w, it.from, false) + (it.from !== 'zh' ? `<button class="say" id="replay">🔊</button>` : '');
      box.innerHTML = head + prompt + `<div class="options">${opts.map(o => `<button class="opt" data-id="${o.id}">${optLabel(o, ansLang)}</button>`).join('')}</div><div id="after"></div>`;
      const rp = $('#replay'); if (rp) rp.onclick = sayIt;
      if (it.qtype === 'listen' || it.from !== 'zh') sayIt();
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const ok = +b.dataset.id === w.id;
        box.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.id === w.id) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        afterAnswer(it, w, ok);
      });
      return;
    }

    // 拼写
    const target = it.to === 'ja' || it.from === 'ja' ? 'ja' : 'ko';
    const from = it.from === target ? 'zh' : it.from;
    box.innerHTML = head + `<div class="q-emoji">${w.em}</div>` + promptHTML(w, from, false) +
      `<p class="muted">请输入${target === 'ko' ? '韩文' : '日语假名'}${target === 'ko' ? `（提示：${mainPart(w.ko).length} 个字）` : ''}</p>
       <input class="type-input ${target}" id="typeIn" autocomplete="off" autocapitalize="off" spellcheck="false">
       <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="hintBtn">🔊 听发音</button><button class="btn primary" id="checkBtn">确定</button></div><div id="after"></div>`;
    const inp = $('#typeIn'); inp.focus();
    $('#hintBtn').onclick = () => target === 'ko' ? sayKo(w) : sayJa(w);
    const check = () => {
      const norm = s => String(s).replace(/[\s()（）・/、]/g, '').toLowerCase();
      const val = norm(inp.value);
      if (!val) return;
      const accepts = target === 'ko' ? [w.ko, mainPart(w.ko)] : [w.jk || w.ja, mainPart(w.jk || w.ja), w.ja, mainPart(w.ja)];
      const ok = accepts.some(a => norm(a) === val) || (target === 'ja' && toHira(val) === norm(toHira(mainPart(w.jk || w.ja))));
      inp.disabled = true; $('#checkBtn').disabled = true;
      afterAnswer(it, w, ok);
    };
    $('#checkBtn').onclick = check;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) check(); });
  }
  const toHira = s => String(s).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  function bindSay(root, w) {
    root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => b.dataset.say === 'ko' ? sayKo(w) : sayJa(w));
  }
  function afterAnswer(it, w, ok) {
    const after = $('#after');
    after.innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? '✔ 正确！' : '✘ 不对，再看一眼'}</div>` + answerHTML(w) +
      `<button class="btn primary big" id="nextQ">下一题 →</button>`;
    bindSay(after, w);
    if (!ok) ((it.from === 'ja' || it.to === 'ja') ? sayJa(w) : sayKo(w));
    const nb = $('#nextQ'); nb.focus();
    nb.onclick = () => grade(it, ok ? 4 : 1);
  }
  function grade(it, q) {
    if (!it.retry) {
      review(it.id, q);
      if (q >= 3) quiz.right++; else quiz.wrongIds.add(it.id);
    }
    if (q < 3 && !it.retry) {
      // 答错的词稍后再练一次（不重复计分）
      const at = Math.min(quiz.items.length, quiz.pos + 4);
      quiz.items.splice(at, 0, Object.assign({}, it, { retry: true }));
    }
    quiz.pos++;
    renderQ();
  }
  function finishQuiz() {
    if (!quiz) return;
    $('#quiz').hidden = true;
    const answered = quiz.items.slice(0, quiz.pos).filter(i => !i.retry).length;
    const res = $('#quizResult');
    res.hidden = false;
    const wrong = [...quiz.wrongIds].map(id => BY_ID.get(id));
    res.innerHTML = `<h2>练习完成</h2><div class="score">${quiz.right} / ${answered}</div>
      <p class="muted">今日还有 ${dueIds().length} 个待复习单词</p>
      ${wrong.length ? `<h3>需要加强的单词</h3><table class="word-table wrong-list">${wrong.map(w => `<tr><td class="em">${w.em}</td><td class="ko">${esc(w.ko)}<span class="roma">${esc(w.rr)}</span></td><td class="ja">${esc(w.ja)}<span class="roma">${esc(w.jk || w.jr)}</span></td><td class="zh">${esc(w.zh)}</td></tr>`).join('')}</table>` : '<p>全部答对，太棒了！🎉</p>'}
      <div class="row" style="justify-content:center"><button class="btn primary" id="again">再练一轮</button><button class="btn" id="backSetup">返回设置</button></div>`;
    $('#again').onclick = () => { res.hidden = true; startPractice(); };
    $('#backSetup').onclick = () => { res.hidden = true; $('#practiceSetup').hidden = false; updateBadge(); };
    quiz = null;
    renderCats();
  }

  /* ---------------- 进度 ---------------- */
  function renderStats() {
    const ids = Object.keys(srs).map(Number).filter(id => BY_ID.has(id));
    const mastered = ids.filter(id => srs[id].iv >= 21).length;
    let streak = 0; for (let d = today(); log[d]; d--) streak++;
    $('#statGrid').innerHTML = [
      ['全书单词', WORDS.length], ['已加入复习', ids.length], ['已掌握（间隔≥21天）', mastered], ['今日待复习', dueIds().length],
      ['今日已复习', log[today()] || 0], ['连续学习天数', streak], ['韩日同源词', WORDS.filter(w => w.tags.includes('韩日同源')).length], ['外来语', WORDS.filter(w => w.tags.includes('外来语')).length],
    ].map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join('');
    $('#catProgress').innerHTML = CATS.map(c => {
      const ws = WORDS.filter(w => w.c === c.id);
      const l = ws.filter(w => srs[w.id]).length;
      const m = ws.filter(w => srs[w.id] && srs[w.id].iv >= 21).length;
      return `<div class="cp-row"><span>${esc(c.zh)}</span><div class="cp-bar"><div class="m" style="width:${m / ws.length * 100}%"></div><div class="l" style="width:${(l - m) / ws.length * 100}%"></div></div><span class="muted">${l}/${ws.length}</span></div>`;
    }).join('') + '<p class="muted">绿色：已掌握　蓝色：学习中</p>';
  }
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ srs, log, v: 1 })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kj-vocab-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  });
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d.srs) throw new Error('bad');
      srs = d.srs; log = d.log || {}; save(KEY_SRS, srs); save(KEY_LOG, log);
      renderStats(); renderCats(); renderLearn(); updateBadge(); toast('导入成功');
    } catch (err) { toast('文件格式不正确'); }
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('确定清空所有学习进度吗？此操作无法撤销。')) return;
    srs = {}; log = {}; save(KEY_SRS, srs); save(KEY_LOG, log);
    renderStats(); renderCats(); renderLearn(); updateBadge();
  });

  /* ---------------- 启动 ---------------- */
  if (!SUBS[ui.sub]) ui.sub = 0;
  renderCats();
  renderLearn();
  updateBadge();
})();
