/* 韩日对照 · 语法与句子模块（独立于单词本） */
(function () {
  'use strict';
  const G = window.GRAMMAR, E = window.GE;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = E.esc;

  /* ---------------- 数据索引 ---------------- */
  const LESSONS = [...G.ko, ...G.ja];
  const L_BY = new Map(LESSONS.map(l => [l.id, l]));
  const langOf = id => id[0] === 'k' ? 'ko' : 'ja';
  const P_BY = new Map();
  LESSONS.forEach(l => { l.lang = langOf(l.id); l.points.forEach(p => { p.lesson = l.id; p.lang = l.lang; P_BY.set(p.id, p); }); });
  G.courses.forEach(c => {
    c.lessons = (c.lang === 'ko' ? G.ko : G.ja).filter(l => c.prefix ? l.id.startsWith(c.prefix) : c.test(l)).map(l => l.id);
    c.lessons.forEach(id => { L_BY.get(id).course = c.key; });
  });
  const C_BY = new Map(G.courses.map(c => [c.key, c]));
  // 对照
  const PAIRS = new Map();
  G.pairs.forEach(([k, j, t, note]) => {
    if (!P_BY.has(k) || !P_BY.has(j)) { console.warn('pair 缺失', k, j); return; }
    (PAIRS.get(k) || PAIRS.set(k, []).get(k)).push({ id: j, t, note });
    (PAIRS.get(j) || PAIRS.set(j, []).get(j)).push({ id: k, t, note });
  });
  const STAGE_OF = new Map();
  G.stages.forEach(s => [...s.ko, ...s.ja].forEach(id => STAGE_OF.set(id, s.n)));

  // 例句：{lang, text, zh, par, pid, lid, idx}
  const SENTS = [];
  LESSONS.forEach(l => l.points.forEach(p => p.eg.forEach((e, i) => {
    SENTS.push({ key: p.id + '#' + i, lang: l.lang, text: e[0], zh: e[1], par: e[2] || '', pid: p.id, lid: l.id });
  })));
  const S_BY = new Map(SENTS.map(s => [s.key, s]));

  // 单词
  function parseWords(l) {
    if (l._w) return l._w;
    l._w = String(l.words || '').split(/;\s+/).map(x => x.trim()).filter(Boolean).map(x => {
      const f = x.split('|');
      if (l.lang === 'ja') return { ja: f[0], zh: f.slice(1).join('|') };
      if (f.length === 2) return { ko: f[0], hj: '', zh: f[1] };
      return { ko: f[0], hj: f[1], zh: f.slice(2).join('|') };
    });
    return l._w;
  }
  // 繁体（韩国汉字）→ 日本新字体，用于找韩日同源词
  const T2J = {}; ('學学國国會会圖図驛駅讀読變変歲歳氣気來来體体當当發発實実樂楽藥薬醫医轉転鐵鉄錢銭經経濟済區区單単對対號号畫画數数舊旧廣広應応歷歴縣県總総續続鄕郷敎教觀観擔担戰戦爭争營営勞労戀恋晝昼參参圓円價価賣売豫予歸帰寫写眞真齒歯傳伝輕軽擧挙處処壓圧檢検驗験險険惡悪兒児黃黄獨独狀状將将裝装擇択譯訳圍囲點点聽聴廳庁靜静淸清館館練練與与亞亜兩両乘乗亂乱佛仏來来侶侶倂併僞偽兒児冰氷劍剣勳勲勵励勸勧卽即卷巻嚴厳國国團団壞壊壽寿奧奥孃嬢實実寢寝將将專専屆届層層嶽岳巖巌帶帯廢廃彈弾徑径從従德徳恆恒惠恵慘惨應応懷懐拂払拔抜挾挟揷挿搜捜擊撃攝摂收収效効敍叙斷断晉晋晩晩曉暁曆暦會会條条來来梅梅樓楼樣様橫横權権歡歓殘残殼殻每毎氣気沒没淚涙淺浅渴渇溪渓滿満瀨瀬燈灯燒焼爐炉爭争爲為狹狭獵猟獸獣瓣弁產産畫画畵画發発盜盗眞真硏研碎砕祕秘禪禅稱称穀穀稻稲穗穂窗窓竊窃絲糸經経綠緑緖緒縱縦繁繁繩縄繪絵續続聲声肅粛脫脱臟臓與与舊旧莊荘藏蔵虛虚蟲虫螢蛍蠶蚕衆衆裏裏覺覚觸触說説謠謡證証讀読變変豐豊貳弐賤賎贊賛輕軽辭辞遞逓遲遅邊辺鄕郷醉酔釀醸鑄鋳鎭鎮關関隨随險険雙双雜雑雞鶏霸覇靈霊顏顔顯顕飜翻餘余騷騒驅駆髮髪鬪闘鷄鶏鹽塩麥麦黑黒默黙齊斉齡齢龍竜').replace(/(.)(.)/g, (m, a, b) => { T2J[a] = b; });
  const toJ = s => [...s].map(c => T2J[c] || c).join('');
  const JA_WORD_BY_KANJI = new Map();
  G.ja.forEach(l => parseWords(l).forEach(w => {
    const k = E.plain(w.ja).replace(/[぀-ゟ゠-ヿ～\s]/g, '');
    if (k.length >= 1) { if (!JA_WORD_BY_KANJI.has(k)) JA_WORD_BY_KANJI.set(k, { w, lid: l.id }); }
    const k2 = E.plain(w.ja).replace(/します$|する$/, '').replace(/[぀-ゟ゠-ヿ～\s]/g, '');
    if (k2 && !JA_WORD_BY_KANJI.has(k2)) JA_WORD_BY_KANJI.set(k2, { w, lid: l.id });
  }));
  function cognateJa(hj) {
    if (!hj || !/^[一-鿿]{2,}$/.test(hj)) return null;
    return JA_WORD_BY_KANJI.get(toJ(hj)) || JA_WORD_BY_KANJI.get(hj) || null;
  }

  /* ---------------- 存储 ---------------- */
  const KEY = 'kjgram.v1';
  const store = Object.assign({ learned: {}, stats: {}, wrong: {}, log: {}, ui: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const ui = Object.assign({ view: 'route', lesson: 'k1-01', ltab: 'grammar', course: 'k1', lecture: 'overview', conjLang: 'ko', conjVerb: 0, ruby: true, roma: true, zh: true, par: true, rate: 0.9 }, store.ui);
  const save = () => { store.ui = ui; localStorage.setItem(KEY, JSON.stringify(store)); };
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  /* ---------------- 通用渲染 ---------------- */
  const sayBtn = (text, lang, cls) => `<button class="say ${cls || ''}" data-say="${esc(text)}" data-lang="${lang}" title="朗读">🔊</button>`;
  function sentHtml(text, lang, opt) {
    opt = opt || {};
    if (lang === 'ja') return `<span class="ja">${E.jaHtml(text, opt)}</span>`;
    return `<span class="ko">${E.rubyHtml(text, opt)}</span>`;
  }
  const romaHtml = (text, lang) => lang === 'ja' ? `<div class="s-roma">${esc(E.romaji(text))}</div>` : '';
  const lessonLabel = id => { const l = L_BY.get(id); return l.lang === 'ko' ? `韩 ${l.book}·${l.n}` : /^中级/.test(l.book) ? `日 中级第${l.n}课` : `日 第${l.n}课`; };
  const lessonTitle = id => { const l = L_BY.get(id); return l.lang === 'ko' ? `${l.title}（${l.zh}）` : l.title; };

  function applyOpts() {
    document.body.classList.toggle('hide-ruby', !ui.ruby);
    document.body.classList.toggle('hide-roma', !ui.roma);
    document.body.classList.toggle('hide-zh', !ui.zh);
    document.body.classList.toggle('hide-par', !ui.par);
    $('#optRuby').checked = ui.ruby; $('#optRoma').checked = ui.roma; $('#optZh').checked = ui.zh; $('#optPar').checked = ui.par;
    $('#optRate').value = String(ui.rate);
  }

  /* ---------------- 视图切换 ---------------- */
  function show(view, push) {
    ui.view = view; save();
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    ({ route: renderRoute, lesson: renderLesson, compare: renderCompare, conj: renderConj, practice: renderPracticeSetup, stats: renderStats })[view]();
    if (push !== false) history.replaceState(null, '', '#' + view + (view === 'lesson' ? '/' + ui.lesson : view === 'compare' ? '/' + ui.lecture : ''));
    window.scrollTo(0, 0);
  }
  function openLesson(id, anchor) {
    if (!L_BY.has(id)) return;
    ui.lesson = id; ui.course = L_BY.get(id).course; ui.ltab = 'grammar';
    show('lesson');
    if (anchor) setTimeout(() => { const el = document.getElementById('gp-' + anchor); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.style.outline = '2px solid #e2c682'; setTimeout(() => el.style.outline = '', 1800); } }, 50);
  }

  /* ---------------- 路线 ---------------- */
  function renderRoute() {
    $('#stageList').innerHTML = G.stages.map(s => {
      const ids = [...s.ko, ...s.ja];
      const done = ids.filter(id => store.learned[id]).length;
      const chip = id => `<span class="chip ${langOf(id)} ${store.learned[id] ? 'done' : ''}" data-open="${id}">${lessonLabel(id)} ${esc(L_BY.get(id).title)}</span>`;
      return `<div class="stage">
        <div class="sn">第 ${s.n} 站</div>
        <h3>${esc(s.title)}</h3>
        <div class="focus">${esc(s.focus)}</div>
        <div class="chips">${s.ko.map(chip).join('')}</div>
        <div class="chips">${s.ja.map(chip).join('')}</div>
        <div class="meter"><div style="width:${Math.round(done / ids.length * 100)}%"></div></div>
        <div class="st-act"><span class="muted" style="flex:1">已学完 ${done}/${ids.length} 课</span>
          <button class="btn small" data-open="${s.ko[0]}">开始学习</button>
          <button class="btn small primary" data-stagepractice="${s.n}">本站练习</button></div>
      </div>`;
    }).join('');
  }

  /* ---------------- 课程 ---------------- */
  function renderCourseSide() {
    $('#courseSwitch').innerHTML = G.courses.map(c => `<button class="${c.lang} ${ui.course === c.key ? 'active' : ''}" data-course="${c.key}">${esc(c.name)}</button>`).join('');
    const c = C_BY.get(ui.course);
    let html = `<div class="grp">${esc(c.src)}</div>`;
    let lastBook = '';
    c.lessons.forEach(id => {
      const l = L_BY.get(id);
      if (l.lang === 'ko' && l.book !== lastBook) { html += `<div class="grp">${l.book} 册</div>`; lastBook = l.book; }
      html += `<div class="li ${id === ui.lesson ? 'active' : ''}" data-open="${id}"><span class="num">${l.lang === 'ko' ? l.n + '과' : '第' + l.n + '课'}</span><span>${esc(l.lang === 'ko' ? l.title + ' ' + l.zh : l.title)}</span>${store.learned[id] ? '<span class="done">✓</span>' : ''}</div>`;
    });
    $('#lessonList').innerHTML = html;
  }
  function pairBox(pid) {
    const ps = PAIRS.get(pid);
    if (!ps || !ps.length) return '';
    const other = P_BY.get(pid).lang === 'ko' ? '日语' : '韩语';
    const tname = { same: '几乎一样', near: '近似', diff: '注意差异' };
    return `<div class="pairs"><div class="ph">⚖️ 韩日对照：${other}里的对应语法</div>` + ps.map(x => {
      const p = P_BY.get(x.id);
      return `<div class="pair" data-goto="${x.id}"><span class="pt ${x.t}">${tname[x.t]}</span><span class="pp ${p.lang}">${esc(p.p)}</span><span>${esc(x.note)}</span><span class="pl">${lessonLabel(p.lesson)}</span></div>`;
    }).join('') + '</div>';
  }
  function exHtml(e, lang, opt) {
    opt = opt || {};
    const other = lang === 'ko' ? 'ja' : 'ko';
    return `<div class="ex sent">
      <div>${sayBtn(e[0], lang)}</div>
      <div>
        <div class="s-main">${sentHtml(e[0], lang, { hl: opt.hl !== false })}</div>
        ${romaHtml(e[0], lang)}
        <div class="s-zh toggleable ${opt.cover ? 'cover' : ''}">${esc(e[1])}</div>
        ${e[2] ? `<div class="s-par">${sayBtn(e[2], other)}<span>${sentHtml(e[2], other, { hl: false })}</span></div>${other === 'ja' ? `<div class="s-par s-roma">${esc(E.romaji(e[2]))}</div>` : ''}` : ''}
      </div></div>`;
  }
  function renderLesson() {
    renderCourseSide();
    const l = L_BY.get(ui.lesson);
    const c = C_BY.get(l.course);
    const idx = c.lessons.indexOf(l.id);
    const prev = c.lessons[idx - 1], next = c.lessons[idx + 1];
    const stage = STAGE_OF.get(l.id);
    let head = `<div class="l-head ${l.lang}">
      <div class="src">${l.lang === 'ko' ? `新延世韩国语 词汇与语法 ${l.book} · 第 ${l.n} 课` : `大家的日语 ${l.book} · 第 ${l.n} 课`}${stage ? ` · 学习路线第 ${stage} 站` : ''}</div>
      <h2 class="${l.lang}">${esc(l.lang === 'ko' ? l.title : '第' + l.n + '课　' + l.title)} <small class="muted">${esc(l.lang === 'ko' ? l.zh : l.topic)}</small></h2>
      ${l.sub ? `<div class="subs muted">本课两个单元：${l.sub.map(esc).join(' ／ ')}</div>` : ''}
      <div class="l-tabs">
        <button class="seg ${ui.ltab === 'grammar' ? 'active' : ''}" data-ltab="grammar">语法 ${l.points.length}</button>
        <button class="seg ${ui.ltab === 'words' ? 'active' : ''}" data-ltab="words">单词 ${parseWords(l).length}</button>
        <button class="seg ${ui.ltab === 'sents' ? 'active' : ''}" data-ltab="sents">句子 ${l.points.reduce((a, p) => a + p.eg.length, 0)}</button>
        <span class="spacer"></span>
        <button class="btn small" data-lessonpractice="${l.id}">✍️ 练习本课</button>
        <button class="btn small ${store.learned[l.id] ? '' : 'primary'}" id="markLearned">${store.learned[l.id] ? '✓ 已学完（点击取消）' : '标记为已学完'}</button>
      </div></div>`;
    let body = '';
    if (ui.ltab === 'grammar') {
      body = l.points.map((p, i) => `<div class="gp" id="gp-${p.id}">
        <div class="gp-head"><span class="gp-pat ${l.lang}">${i + 1}. ${esc(p.p)}</span><span class="gp-zh">${esc(p.zh)}</span></div>
        <div class="gp-form">接续：<b class="${l.lang}">${esc(p.f)}</b></div>
        <div class="gp-d">${esc(p.d)}</div>
        ${p.ety ? `<div class="ety">📜 词源 / 构造：${esc(p.ety)}</div>` : ''}
        ${p.eg.map(e => exHtml(e, l.lang)).join('')}
        ${pairBox(p.id)}
      </div>`).join('');
    } else if (ui.ltab === 'words') {
      const ws = parseWords(l);
      if (l.lang === 'ko') {
        body = `<table class="w-table"><tr><th></th><th>韩语</th><th>汉字</th><th>中文</th><th>日语同源词（本站日语课里出现的）</th></tr>` + ws.map(w => {
          const cg = cognateJa(w.hj);
          return `<tr><td>${sayBtn(w.ko, 'ko')}</td><td class="w-main ko">${esc(w.ko)}</td><td class="hj">${esc(w.hj)}</td><td class="zh">${esc(w.zh)}</td>
          <td class="cog">${cg ? `<span class="cog-tag">韩日同源</span>${sayBtn(cg.w.ja, 'ja')} <span class="ja">${E.jaHtml(cg.w.ja)}</span> <span class="muted">（${lessonLabel(cg.lid)}）</span>` : ''}</td></tr>`;
        }).join('') + '</table><p class="muted">「汉字」一栏是该韩语词对应的汉字（韩国用繁体字形）；固有词没有汉字。</p>';
      } else {
        body = `<table class="w-table"><tr><th></th><th>日语</th><th>罗马字</th><th>中文</th></tr>` + ws.map(w =>
          `<tr><td>${sayBtn(w.ja, 'ja')}</td><td class="w-main ja">${E.jaHtml(w.ja)}</td><td class="roma">${esc(E.romaji(w.ja))}</td><td class="zh">${esc(w.zh)}</td></tr>`).join('') + '</table>';
      }
    } else {
      const all = l.points.flatMap(p => p.eg);
      body = `<div class="sent-tools">
        <button class="btn primary" id="playAll">▶ 连续朗读全部（跟读）</button>
        <button class="btn" id="stopAll">■ 停止</button>
        <label><input type="checkbox" id="coverZh"> 遮住中文（点一下显示）</label>
        <label><input type="checkbox" id="playPar" checked> 连读对照句</label>
      </div><div class="gp">${all.map(e => exHtml(e, l.lang, { cover: ui.coverZh, hl: false })).join('')}</div>`;
    }
    const nav = `<div class="l-nav">${prev ? `<button class="btn" data-open="${prev}">← ${esc(lessonLabel(prev))} ${esc(L_BY.get(prev).title)}</button>` : '<span></span>'}${next ? `<button class="btn" data-open="${next}">${esc(lessonLabel(next))} ${esc(L_BY.get(next).title)} →</button>` : '<span></span>'}</div>`;
    $('#lessonMain').innerHTML = head + body + nav;
    if (ui.ltab === 'sents') { $('#coverZh').checked = !!ui.coverZh; }
  }

  /* 连续朗读 */
  let playing = false;
  function playAll(list) {
    playing = true;
    let i = 0;
    const step = () => {
      if (!playing || i >= list.length) { playing = false; return; }
      const [t, lang] = list[i++];
      const u = E.speak(t, lang, ui.rate);
      if (!u) return;
      u.onend = () => setTimeout(step, 900);
      u.onerror = () => setTimeout(step, 300);
    };
    step();
  }

  /* ---------------- 韩日对比 ---------------- */
  function renderCompare() {
    const items = [...G.lectures.map(x => [x.id, x.title]), ['pairs', '📋 语法对照总表']];
    $('#lectureList').innerHTML = items.map(([id, t]) => `<div class="li ${ui.lecture === id ? 'active' : ''}" data-lecture="${id}">${esc(t)}</div>`).join('');
    if (ui.lecture === 'pairs') {
      const tname = { same: '几乎一样', near: '近似', diff: '注意差异' };
      $('#lecture').innerHTML = `<h2>语法对照总表</h2><p>共 ${G.pairs.length} 组。<span class="pt same">几乎一样</span> 可以直接套用；<span class="pt near">近似</span> 意思相近但用法有差别；<span class="pt diff">注意差异</span> 看起来像，最容易出错。点击任一格跳到对应课。</p>
      <table class="cmp-table pair-all"><tr><th>韩语</th><th>日语</th><th>关系</th><th>说明</th></tr>` + G.pairs.filter(([k, j]) => P_BY.has(k) && P_BY.has(j)).map(([k, j, t, n]) =>
        `<tr><td class="ko" data-goto="${k}">${esc(P_BY.get(k).p)}<br><small class="muted">${lessonLabel(P_BY.get(k).lesson)}</small></td><td class="ja" data-goto="${j}">${esc(P_BY.get(j).p)}<br><small class="muted">${lessonLabel(P_BY.get(j).lesson)}</small></td><td><span class="pt ${t}">${tname[t]}</span></td><td>${esc(n)}</td></tr>`).join('') + '</table>';
    } else {
      const lec = G.lectures.find(x => x.id === ui.lecture) || G.lectures[0];
      $('#lecture').innerHTML = `<h2>${esc(lec.title)}</h2>` + lec.html;
    }
  }

  /* ---------------- 活用表 ---------------- */
  const IRR_NOTE = {
    '': '规则变化。', 'ㄹ': 'ㄹ 脱落：遇到 ㄴ・ㅂ・ㅅ 开头的词尾时 ㄹ 消失（사세요、삽니다、사는）；-(으) 类词尾不加 으（살면）。',
    '으': '으 脱落：遇到 -아/어 时 ㅡ 消失，按前一个字的元音选 아/어（바쁘다→바빠요，쓰다→써요）。',
    'ㅂ': 'ㅂ 不规则：遇到元音时 ㅂ 变成 우（덥다→더워요、더우면），돕다・곱다 变 와（도와요）。',
    'ㄷ': 'ㄷ 不规则：遇到元音时 ㄷ 变 ㄹ（듣다→들어요、들으면）。',
    '르': '르 不规则：遇到 -아/어 时 르 变 ㄹ라/ㄹ러（모르다→몰라요，부르다→불러요）。',
    'ㅅ': 'ㅅ 不规则：遇到元音时 ㅅ 脱落，且不缩约（낫다→나아요、나으면）。',
    'ㅎ': 'ㅎ 不规则：遇到 -아/어 时 ㅎ 脱落、元音变 ㅐ（빨갛다→빨개요），遇到 -(으)ㄴ/면 时 ㅎ 和 으 一起脱落（빨간、빨가면）。'
  };
  function renderConj() {
    $$('[data-cl]').forEach(b => b.classList.toggle('active', b.dataset.cl === ui.conjLang));
    const list = ui.conjLang === 'ko' ? G.koVerbs : G.jaVerbs;
    if (ui.conjVerb >= list.length) ui.conjVerb = 0;
    $('#conjVerb').innerHTML = list.map((v, i) => `<option value="${i}" ${i === ui.conjVerb ? 'selected' : ''}>${esc(ui.conjLang === 'ja' ? E.plain(v[0]) : v[0])}　${esc(v[2])}${ui.conjLang === 'ko' && v[1] ? '（' + v[1] + ' 不规则）' : ''}</option>`).join('');
    const v = list[ui.conjVerb];
    if (ui.conjLang === 'ko') {
      const isAdj = G.koAdj.includes(v[0]);
      $('#conjInfo').textContent = `${v[2]} · ${isAdj ? '形容词' : '动词'}`;
      $('#conjTable').innerHTML = `<table class="w-table"><tr><th></th><th>形式</th><th>结果</th></tr>` + E.KO_FORMS.map(f => {
        const r = E.koConj(v[0], v[1], f.id, isAdj);
        return `<tr><td>${sayBtn(r, 'ko')}</td><td>${esc(f.name)}</td><td class="w-main ko">${esc(r)}</td></tr>`;
      }).join('') + '</table>';
      $('#conjNote').innerHTML = `<b>${esc(v[0])}</b>：${esc(IRR_NOTE[v[1]] || IRR_NOTE[''])}<br>韩语看词干最后一个元音：ㅏ・ㅗ 接 아，其他接 어；하다 变 해。有收音的词干接 -(으) 类词尾要加 으。`;
    } else {
      const gname = { 1: 'Ⅰ类（五段）', 2: 'Ⅱ类（一段）', 3: 'Ⅲ类（不规则）' }[v[1]];
      $('#conjInfo').textContent = `${v[2]} · ${gname}`;
      $('#conjTable').innerHTML = `<table class="w-table"><tr><th></th><th>形式</th><th>结果</th><th>罗马字</th></tr>` + E.JA_FORMS.map(f => {
        const r = E.jaConj(v[0], v[1], f.id);
        return `<tr><td>${sayBtn(r, 'ja')}</td><td>${esc(f.name)}</td><td class="w-main ja">${E.jaHtml(r)}</td><td class="roma">${esc(E.romaji(r))}</td></tr>`;
      }).join('') + '</table>';
      const note = { 1: 'Ⅰ类：把词尾的 u 段换到 a/i/e/o 段。て/た形 有音便：う・つ・る→って，む・ぶ・ぬ→んで，く→いて（行く 例外：行って），ぐ→いで，す→して。', 2: 'Ⅱ类：去掉 る 直接接（食べ+ます/ない/て/た）。可能和被动形式相同：～られる。', 3: 'Ⅲ类：する・来る 要单独记。「名词+する」（勉強する）按 する 变化。' }[v[1]];
      $('#conjNote').innerHTML = esc(note) + '<br>对照韩语：日语 て形 ≈ 韩语 -아서/어서・-고；ない形 ≈ 안 / -지 않다；可能形 ≈ -(으)ㄹ 수 있다；意向形 ≈ -자 / -(으)ㄹ까。';
    }
  }

  /* ---------------- 练习题 ---------------- */
  function lessonsInScope(scope) {
    const lang = ($('input[name=plang]:checked') || {}).value || 'both';
    let ids = [];
    if (scope === 'lesson') ids = [ui.lesson];
    else if (scope === 'stage') { const s = G.stages.find(x => x.n === +$('#pStage').value); ids = [...s.ko, ...s.ja]; }
    else if (scope === 'learned') ids = Object.keys(store.learned).filter(id => L_BY.has(id));
    else if (scope === 'course') ids = C_BY.get($('#pCourse').value).lessons.slice();
    if (scope !== 'lesson') ids = ids.filter(id => lang === 'both' || langOf(id) === lang);
    return ids;
  }
  function renderPracticeSetup() {
    $('#pSetup').hidden = false; $('#pQuiz').hidden = true; $('#pResult').hidden = true;
    $('#pCurLesson').textContent = `${lessonLabel(ui.lesson)} ${L_BY.get(ui.lesson).title}`;
    if (!$('#pStage').options.length) $('#pStage').innerHTML = G.stages.map(s => `<option value="${s.n}">${s.n}：${esc(s.title)}</option>`).join('');
    if (!$('#pCourse').options.length) $('#pCourse').innerHTML = G.courses.map(c => `<option value="${c.key}">${esc(c.name)}</option>`).join('');
    if (STAGE_OF.has(ui.lesson)) $('#pStage').value = STAGE_OF.get(ui.lesson);
    $('#pCourse').value = L_BY.get(ui.lesson).course;
    $('#pWrongN').textContent = Object.keys(store.wrong).length;
    $('#pMsg').textContent = '';
  }

  const targets = t => (String(t).match(/\[([^\]]*)\]/g) || []).map(x => x.slice(1, -1));
  const optHtml = (t, lang) => lang === 'ja' ? `<span class="ja">${E.jaHtml(t)}</span>` : `<span class="ko">${esc(t)}</span>`;
  const near = (a, b) => { // 课号距离，用于挑干扰项
    const la = L_BY.get(a), lb = L_BY.get(b);
    if (la.lang !== lb.lang) return 999;
    const ia = LESSONS.indexOf(la), ib = LESSONS.indexOf(lb);
    return Math.abs(ia - ib);
  };
  function pickDistract(pool, answer, n, keyFn, lid) {
    keyFn = keyFn || (x => x);
    const seen = new Set([keyFn(answer)]);
    const sorted = E.shuffle(pool.slice()).sort((a, b) => (lid ? near(a.lid, lid) - near(b.lid, lid) : 0));
    const out = [];
    for (const x of sorted) { const k = keyFn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } if (out.length >= n) break; }
    return out;
  }

  /* 题目生成：每题是 {kind, key, lang, ...}，可由 key 重建（错题本用） */
  function makeQ(kind, s, extra) {
    const lang = s ? s.lang : extra.lang;
    switch (kind) {
      case 'cloze': {
        const tg = targets(s.text);
        if (tg.length !== 1) return null;
        const ans = tg[0];
        const p = P_BY.get(s.pid);
        let pool = SENTS.filter(x => x.lang === lang && x.key !== s.key).map(x => ({ t: targets(x.text), lid: x.lid })).filter(x => x.t.length === 1).map(x => ({ v: x.t[0], lid: x.lid }));
        const alts = (p.alt || []).filter(a => !/^-|\//.test(a) && a !== ans).map(a => ({ v: a, lid: s.lid }));
        const norm = v => E.plain(v).replace(/\s/g, '');
        const ds = pickDistract([...alts, ...alts, ...pool], { v: ans }, 3, x => norm(x.v), s.lid);
        if (ds.length < 3) return null;
        return { kind, key: 'cloze|' + s.key, lang, s, ans, opts: E.shuffle([ans, ...ds.map(x => x.v)]) };
      }
      case 'order': {
        const toks = E.stripBrackets(s.text).trim().split(/\s+/);
        if (toks.length < 3 || toks.length > 9 || /[AB]：|[AB]:|……/.test(s.text)) return null;
        let sh; let tries = 0;
        do { sh = E.shuffle(toks.map((t, i) => ({ t, i }))); tries++; } while (tries < 10 && sh.every((x, i) => x.i === i));
        return { kind, key: 'order|' + s.key, lang, s, toks, sh };
      }
      case 'trans': {
        const pool = SENTS.filter(x => x.lang === lang && x.key !== s.key);
        const ds = pickDistract(pool, s, 3, x => E.plain(x.text), s.lid);
        return { kind, key: 'trans|' + s.key, lang, s, opts: E.shuffle([s, ...ds]) };
      }
      case 'listen': {
        const pool = SENTS.filter(x => x.key !== s.key);
        const ds = pickDistract(pool, s, 3, x => x.zh, s.lid);
        return { kind, key: 'listen|' + s.key, lang, s, opts: E.shuffle([s, ...ds]) };
      }
      case 'pair': {
        if (!s.par) return null;
        const dir = (extra && extra.dir) || (Math.random() < 0.5 ? 'fwd' : 'rev');
        // fwd：给 s.text（本语言），选另一语言；rev：给对照句，选本语言句
        const pool = SENTS.filter(x => x.par && x.key !== s.key);
        const ds = pickDistract(pool, s, 3, x => x.zh, s.lid);
        return { kind, key: 'pair|' + s.key + '|' + dir, lang, s, dir, opts: E.shuffle([s, ...ds]) };
      }
      case 'meaning': {
        const p = extra.p;
        const pool = [...P_BY.values()].filter(x => x.id !== p.id).map(x => ({ v: x.zh, lid: x.lesson }));
        const ds = pickDistract(pool, { v: p.zh }, 3, x => x.v, p.lesson);
        return { kind, key: 'meaning|' + p.id, lang: p.lang, p, opts: E.shuffle([p.zh, ...ds.map(x => x.v)]) };
      }
      case 'conj': {
        const { cl, vi, form } = extra;
        if (cl === 'ko') {
          const v = G.koVerbs[vi]; const isAdj = G.koAdj.includes(v[0]);
          const ans = E.koConj(v[0], v[1], form, isAdj);
          const wr = E.shuffle(E.koWrong(v[0], v[1], form, isAdj)).slice(0, 3);
          if (wr.length < 3) return null;
          return { kind, key: `conj|ko|${vi}|${form}`, lang: 'ko', v, form, fname: E.KO_FORMS.find(f => f.id === form).name, ans, opts: E.shuffle([ans, ...wr]) };
        }
        const v = G.jaVerbs[vi];
        const ans = E.jaConj(v[0], v[1], form);
        const wr = E.shuffle(E.jaWrong(v[0], v[1], form).filter(x => E.plain(x) !== E.plain(ans))).slice(0, 3);
        if (wr.length < 3) return null;
        return { kind, key: `conj|ja|${vi}|${form}`, lang: 'ja', v, form, fname: E.JA_FORMS.find(f => f.id === form).name, ans, opts: E.shuffle([ans, ...wr]) };
      }
    }
    return null;
  }
  function rebuild(key) {
    const f = key.split('|');
    if (f[0] === 'meaning') return P_BY.has(f[1]) ? makeQ('meaning', null, { p: P_BY.get(f[1]) }) : null;
    if (f[0] === 'conj') return makeQ('conj', null, { cl: f[1], vi: +f[2], form: f[3], lang: f[1] });
    const s = S_BY.get(f[1]);
    if (!s) return null;
    return makeQ(f[0], s, { dir: f[2] });
  }

  let Q = null; // 当前测验 {list, i, ok, wrongs, answered}
  function startPractice(scopeOverride, idsOverride) {
    const scope = scopeOverride || $('input[name=pscope]:checked').value;
    const kinds = $$('input[name=pkind]:checked').map(x => x.value);
    const N = Math.max(5, Math.min(60, +$('#pN').value || 15));
    const lang = $('input[name=plang]:checked').value;
    let list = [];
    if (scope === 'wrong') {
      list = E.shuffle(Object.keys(store.wrong)).map(rebuild).filter(Boolean).slice(0, N);
      if (!list.length) { $('#pMsg').textContent = '错题本是空的 👍'; return; }
    } else {
      if (!kinds.length) { $('#pMsg').textContent = '请至少选一种题型。'; return; }
      const ids = idsOverride || lessonsInScope(scope);
      if (!ids.length) { $('#pMsg').textContent = scope === 'learned' ? '还没有标记「已学完」的课。可以在课程页点「标记为已学完」。' : '这个范围里没有课。'; return; }
      const idset = new Set(ids);
      const sents = SENTS.filter(s => idset.has(s.lid));
      const pts = [...P_BY.values()].filter(p => idset.has(p.lesson));
      const cands = [];
      kinds.forEach(k => {
        if (k === 'meaning') pts.forEach(p => cands.push(() => makeQ('meaning', null, { p })));
        else if (k === 'conj') {
          const langs = lang === 'both' ? [...new Set(ids.map(langOf))] : [lang];
          langs.forEach(cl => {
            const vs = cl === 'ko' ? G.koVerbs : G.jaVerbs; const fs = cl === 'ko' ? E.KO_FORMS : E.JA_FORMS;
            const maxForm = cl === 'ja' ? Math.max(4, Math.min(fs.length, ids.filter(i => langOf(i) === 'ja').reduce((m, i) => Math.max(m, (/^中级/.test(L_BY.get(i).book) ? 10 : Math.ceil(L_BY.get(i).n / 5))), 0))) : fs.length;
            for (let t = 0; t < 12; t++) { const vi = Math.floor(Math.random() * vs.length); const form = fs[Math.floor(Math.random() * maxForm)].id; cands.push(() => makeQ('conj', null, { cl, vi, form })); }
          });
        } else sents.forEach(s => cands.push(() => makeQ(k, s)));
      });
      const seen = new Set();
      for (const mk of E.shuffle(cands)) {
        if (list.length >= N) break;
        const q = mk();
        if (q && !seen.has(q.key)) { seen.add(q.key); list.push(q); }
      }
      if (!list.length) { $('#pMsg').textContent = '这个范围里出不了所选题型，换一种题型试试。'; return; }
    }
    Q = { list, i: 0, ok: 0, wrongs: [], answered: false, scope };
    $('#pSetup').hidden = true; $('#pResult').hidden = true; $('#pQuiz').hidden = false;
    show('practice', true); $('#pSetup').hidden = true; $('#pQuiz').hidden = false;
    renderQ();
  }

  const KIND_NAME = { cloze: '语法填空', order: '句子排序', trans: '看中文选句子', listen: '听力理解', pair: '韩日互译', meaning: '语法意思', conj: '活用变形' };
  function renderQ() {
    const q = Q.list[Q.i];
    Q.answered = false;
    $('#pBar').style.width = (Q.i / Q.list.length * 100) + '%';
    $('#pPos').textContent = `${Q.i + 1} / ${Q.list.length}`;
    const L = q.lang === 'ko' ? '韩语' : '日语';
    let h = `<div class="q-type">${KIND_NAME[q.kind]} · ${L}${q.s ? ' · ' + lessonLabel(q.s.lid) : q.p ? ' · ' + lessonLabel(q.p.lesson) : ''}</div>`;
    const opts = (arr, render, cls) => `<div class="options ${cls || ''}">${arr.map((o, i) => `<button class="opt ${cls ? 'long' : ''}" data-i="${i}">${render(o)}</button>`).join('')}</div>`;
    if (q.kind === 'cloze') {
      h += `<div class="q-sent">${sentHtml(q.s.text, q.lang, { blank: true })}</div><div class="q-zh">${esc(q.s.zh)}</div><div class="q-hint">选出填入空格的正确形式</div>`;
      h += opts(q.opts, o => optHtml(o, q.lang));
    } else if (q.kind === 'order') {
      h += `<div class="q-zh" style="font-size:20px;margin-top:14px">${esc(q.s.zh)}</div><div class="q-hint">按正确语序点击词块（${q.lang === 'ko' ? '韩语' : '日语'}：主语 → …… → 谓语在最后）</div>
        <div class="built" id="built"></div><div class="tokens" id="toks">${q.sh.map((x, k) => `<button class="tok" data-k="${k}">${sentHtml(x.t, q.lang, { hl: false })}</button>`).join('')}</div>
        <div class="q-actions"><button class="btn" id="ordUndo">↶ 撤销</button><button class="btn primary" id="ordCheck">检查</button></div>`;
      Q.built = [];
    } else if (q.kind === 'trans') {
      h += `<div class="q-sent" style="font-size:24px">${esc(q.s.zh)}</div><div class="q-hint">选出意思相同的${L}句子</div>`;
      h += opts(q.opts, o => sentHtml(o.text, q.lang, { hl: false }), 'one-col');
    } else if (q.kind === 'listen') {
      h += `<button class="say big-say" id="qPlay">🔊</button><div class="q-hint">听${L}句子，选出它的意思（可以多听几遍）</div>`;
      h += opts(q.opts, o => esc(o.zh), 'one-col');
      setTimeout(() => E.speak(q.s.text, q.lang, ui.rate), 250);
    } else if (q.kind === 'pair') {
      const giveLang = q.dir === 'fwd' ? q.lang : (q.lang === 'ko' ? 'ja' : 'ko');
      const giveText = q.dir === 'fwd' ? q.s.text : q.s.par;
      const wantLang = giveLang === 'ko' ? 'ja' : 'ko';
      h += `<div class="q-sent">${sayBtn(giveText, giveLang)} ${sentHtml(giveText, giveLang, { hl: false })}</div><div class="q-hint">选出意思对应的${wantLang === 'ko' ? '韩语' : '日语'}句子</div>`;
      h += opts(q.opts, o => { const t = q.dir === 'fwd' ? (o.lang === q.lang ? o.par : o.text) : (o.lang === q.lang ? o.text : o.par); return sentHtml(t, wantLang, { hl: false }); }, 'one-col');
      // 干扰项可能来自另一语言的课，统一取「wantLang」那一边
      q.optText = q.opts.map(o => (o.lang === wantLang ? o.text : o.par));
    } else if (q.kind === 'meaning') {
      h += `<div class="q-sent ${q.lang}">${esc(q.p.p)}</div><div class="q-hint">这个语法是什么意思？</div>`;
      h += opts(q.opts, o => esc(o));
    } else if (q.kind === 'conj') {
      const base = q.lang === 'ja' ? E.jaHtml(q.v[0]) : esc(q.v[0]);
      h += `<div class="q-sent"><span class="${q.lang}">${base}</span>　<small class="muted">${esc(q.v[2])}</small></div><div class="q-zh">→ ${esc(q.fname)}</div>`;
      h += opts(q.opts, o => optHtml(o, q.lang));
    }
    h += `<div id="qFeedback"></div>`;
    $('#pCard').innerHTML = h;
    if (q.kind === 'pair') {
      // 重新渲染选项文字（上面 opts 里已按 wantLang 渲染）
      $$('#pCard .opt').forEach((b, i) => { b.innerHTML = sentHtml(q.optText[i], q.dir === 'fwd' ? (q.lang === 'ko' ? 'ja' : 'ko') : q.lang, { hl: false }); });
    }
  }
  function isCorrect(q, i) {
    if (q.kind === 'cloze' || q.kind === 'conj') return q.opts[i] === q.ans;
    if (q.kind === 'meaning') return q.opts[i] === q.p.zh;
    return q.opts[i] === q.s;
  }
  function explainHtml(q) {
    if (q.kind === 'conj') {
      const note = q.lang === 'ko' ? (IRR_NOTE[q.v[1]] || '') : { 1: 'Ⅰ类（五段）动词', 2: 'Ⅱ类（一段）动词', 3: 'Ⅲ类（不规则）动词' }[q.v[1]];
      return `<div class="explain">${sayBtn(q.ans, q.lang)} 正确答案：${optHtml(q.ans, q.lang)}<br>${esc(note)}</div>`;
    }
    const p = q.p || P_BY.get(q.s.pid);
    let h = `<div class="explain">`;
    if (q.s) {
      const other = q.lang === 'ko' ? 'ja' : 'ko';
      h += `${sayBtn(q.s.text, q.lang)} ${sentHtml(q.s.text, q.lang)}<br>${q.lang === 'ja' ? `<span class="s-roma muted">${esc(E.romaji(q.s.text))}</span><br>` : ''}<span class="zh">${esc(q.s.zh)}</span>`;
      if (q.s.par) h += `<br>${sayBtn(q.s.par, other)} ${sentHtml(q.s.par, other, { hl: false })}`;
      h += '<hr style="border:0;border-top:1px dashed var(--line)">';
    }
    h += `<b class="${p.lang}">${esc(p.p)}</b>：${esc(p.zh)}。${esc(p.d.length > 120 ? p.d.slice(0, 120) + '……' : p.d)} <a href="#" data-goto="${p.id}">查看讲解 →</a></div>`;
    return h;
  }
  function answer(ok) {
    const q = Q.list[Q.i];
    Q.answered = true;
    const lid = q.s ? q.s.lid : q.p ? q.p.lesson : null;
    if (lid) { const st = store.stats[lid] || (store.stats[lid] = { n: 0, ok: 0 }); st.n++; if (ok) st.ok++; }
    const d = today(); store.log[d] = (store.log[d] || 0) + 1;
    if (ok) {
      Q.ok++;
      if (store.wrong[q.key]) { store.wrong[q.key].streak = (store.wrong[q.key].streak || 0) + 1; if (store.wrong[q.key].streak >= 2) delete store.wrong[q.key]; }
    } else {
      Q.wrongs.push(q);
      store.wrong[q.key] = { miss: ((store.wrong[q.key] || {}).miss || 0) + 1, streak: 0, day: d };
    }
    save(); updateBadge();
    $('#qFeedback').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}" style="text-align:center">${ok ? '✔ 正确！' : '✘ 不对'}</div>${explainHtml(q)}
      <div class="q-actions"><button class="btn primary" id="qNext">${Q.i + 1 < Q.list.length ? '下一题 →' : '查看结果'}</button></div>`;
    if (q.s && (q.kind !== 'listen')) E.speak(q.s.text, q.lang, ui.rate);
    $('#qNext').focus();
  }
  function nextQ() {
    Q.i++;
    if (Q.i >= Q.list.length) return finishQuiz();
    renderQ();
  }
  function finishQuiz() {
    $('#pQuiz').hidden = true; $('#pResult').hidden = false;
    const pct = Math.round(Q.ok / Q.list.length * 100);
    $('#pResult').innerHTML = `<div class="score">${Q.ok} / ${Q.list.length}</div><p>正确率 ${pct}%${pct >= 90 ? ' 🎉 太棒了！' : pct >= 70 ? ' 👍 不错！' : ' 继续加油，错题已经收进错题本。'}</p>
      ${Q.wrongs.length ? `<div class="wrong-list"><h3>本次错题</h3>${Q.wrongs.map(q => `<div class="wrong-item">${q.s ? `${sayBtn(q.s.text, q.lang)} ${sentHtml(q.s.text, q.lang)} <span class="zh">— ${esc(q.s.zh)}</span>` : q.p ? `<b class="${q.lang}">${esc(q.p.p)}</b>：${esc(q.p.zh)}` : `${optHtml(q.lang === 'ja' ? q.v[0] : q.v[0], q.lang)} → ${esc(q.fname)}：${optHtml(q.ans, q.lang)}`}</div>`).join('')}</div>` : ''}
      <div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" id="pAgain">再练一组</button><button class="btn" id="pBack">返回设置</button>${Q.wrongs.length ? '<button class="btn" id="pWrongNow">马上练错题</button>' : ''}</div>`;
  }
  function updateBadge() {
    const n = Object.keys(store.wrong).length;
    $('#wrongBadge').hidden = n === 0; $('#wrongBadge').textContent = n;
  }

  /* ---------------- 进度 ---------------- */
  function renderStats() {
    const learned = Object.keys(store.learned).filter(id => L_BY.has(id)).length;
    const tot = Object.values(store.stats).reduce((a, s) => ({ n: a.n + s.n, ok: a.ok + s.ok }), { n: 0, ok: 0 });
    let streak = 0; for (let d = today(); store.log[d]; d--) streak++;
    $('#gStatGrid').innerHTML = [
      ['已学完的课', `${learned} / ${LESSONS.length}`], ['做题总数', tot.n], ['正确率', tot.n ? Math.round(tot.ok / tot.n * 100) + '%' : '—'], ['连续做题天数', streak], ['错题本', Object.keys(store.wrong).length], ['今日做题', store.log[today()] || 0]
    ].map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join('');
    $('#gCourseProg').innerHTML = G.courses.map(c => {
      const done = c.lessons.filter(id => store.learned[id]).length;
      const st = c.lessons.reduce((a, id) => { const s = store.stats[id]; return s ? { n: a.n + s.n, ok: a.ok + s.ok } : a; }, { n: 0, ok: 0 });
      return `<div class="cp-row"><span class="${c.lang}">${esc(c.name)}</span><div class="cp-bar"><div class="m" style="width:${done / c.lessons.length * 100}%"></div></div><span class="muted">${done}/${c.lessons.length} 课 · ${st.n ? Math.round(st.ok / st.n * 100) + '%' : '—'}</span></div>`;
    }).join('');
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', ev => {
    const t = ev.target.closest('button, [data-open], [data-goto], [data-lecture], [data-course], .cover, a[data-goto]');
    if (!t) return;
    if (t.dataset.say !== undefined && t.dataset.lang) { ev.stopPropagation(); E.speak(t.dataset.say, t.dataset.lang, ui.rate); return; }
    if (t.dataset.view) return show(t.dataset.view);
    if (t.dataset.open) return openLesson(t.dataset.open);
    if (t.dataset.goto) { ev.preventDefault(); const p = P_BY.get(t.dataset.goto); if (p) { if (Q && !$('#pQuiz').hidden) Q = null; openLesson(p.lesson, p.id); } return; }
    if (t.dataset.course) { ui.course = t.dataset.course; const c = C_BY.get(ui.course); if (!c.lessons.includes(ui.lesson)) ui.lesson = c.lessons[0]; save(); return renderLesson(); }
    if (t.dataset.ltab) { ui.ltab = t.dataset.ltab; save(); return renderLesson(); }
    if (t.dataset.lecture) { ui.lecture = t.dataset.lecture; save(); history.replaceState(null, '', '#compare/' + ui.lecture); return renderCompare(); }
    if (t.dataset.cl) { ui.conjLang = t.dataset.cl; ui.conjVerb = 0; save(); return renderConj(); }
    if (t.dataset.stagepractice) { const s = G.stages.find(x => x.n === +t.dataset.stagepractice); show('practice'); $('input[name=pscope][value=stage]').checked = true; $('#pStage').value = s.n; return startPractice('stage'); }
    if (t.dataset.lessonpractice) { ui.lesson = t.dataset.lessonpractice; show('practice'); $('input[name=pscope][value=lesson]').checked = true; return startPractice('lesson', [ui.lesson]); }
    if (t.classList.contains('cover')) { t.classList.remove('cover'); return; }
    switch (t.id) {
      case 'settingsBtn': $('#settings').hidden = !$('#settings').hidden; return;
      case 'markLearned': if (store.learned[ui.lesson]) delete store.learned[ui.lesson]; else store.learned[ui.lesson] = today(); save(); return renderLesson();
      case 'playAll': {
        const l = L_BY.get(ui.lesson); const other = l.lang === 'ko' ? 'ja' : 'ko'; const withPar = $('#playPar').checked;
        const list = []; l.points.forEach(p => p.eg.forEach(e => { list.push([e[0], l.lang]); if (withPar && e[2]) list.push([e[2], other]); }));
        return playAll(list);
      }
      case 'stopAll': playing = false; if (window.speechSynthesis) speechSynthesis.cancel(); return;
      case 'pStart': return startPractice();
      case 'pQuit': Q = null; return renderPracticeSetup();
      case 'qNext': return nextQ();
      case 'qPlay': return E.speak(Q.list[Q.i].s.text, Q.list[Q.i].lang, ui.rate);
      case 'pAgain': return startPractice(Q.scope === 'wrong' ? 'wrong' : undefined);
      case 'pBack': return renderPracticeSetup();
      case 'pWrongNow': return startPractice('wrong');
      case 'ordUndo': { if (!Q || Q.answered) return; const k = Q.built.pop(); if (k !== undefined) { $(`#toks .tok[data-k="${k}"]`).classList.remove('used'); renderBuilt(); } return; }
      case 'ordCheck': {
        if (!Q || Q.answered) return;
        const q = Q.list[Q.i];
        const got = Q.built.map(k => q.sh[k].t).join(' ');
        const ok = got === q.toks.join(' ');
        return answer(ok);
      }
      case 'gExport': {
        const blob = new Blob([JSON.stringify(store, null, 1)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kj-grammar-progress.json'; a.click(); return;
      }
      case 'gReset': if (confirm('确定清空语法模块的全部进度吗？（单词本不受影响）')) { store.learned = {}; store.stats = {}; store.wrong = {}; store.log = {}; save(); updateBadge(); renderStats(); } return;
    }
    if (t.classList.contains('tok') && t.closest('#toks')) {
      if (!Q || Q.answered) return;
      Q.built.push(+t.dataset.k); t.classList.add('used'); renderBuilt(); return;
    }
    if (t.classList.contains('opt') && Q && !Q.answered) {
      const q = Q.list[Q.i]; const i = +t.dataset.i;
      const ok = isCorrect(q, i);
      $$('#pCard .opt').forEach((b, k) => { if (isCorrect(q, k)) b.classList.add('right'); });
      if (!ok) t.classList.add('wrong');
      return answer(ok);
    }
  });
  function renderBuilt() {
    const q = Q.list[Q.i];
    $('#built').innerHTML = Q.built.map(k => `<span class="tok">${sentHtml(q.sh[k].t, q.lang, { hl: false })}</span>`).join(q.lang === 'ko' ? ' ' : '');
  }
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id === 'optRuby') ui.ruby = t.checked;
    else if (t.id === 'optRoma') ui.roma = t.checked;
    else if (t.id === 'optZh') ui.zh = t.checked;
    else if (t.id === 'optPar') ui.par = t.checked;
    else if (t.id === 'optRate') ui.rate = +t.value;
    else if (t.id === 'coverZh') { ui.coverZh = t.checked; save(); return renderLesson(); }
    else if (t.id === 'conjVerb') { ui.conjVerb = +t.value; save(); return renderConj(); }
    else if (t.id === 'gImport') {
      const f = t.files[0]; if (!f) return;
      f.text().then(txt => { try { const d = JSON.parse(txt); ['learned', 'stats', 'wrong', 'log'].forEach(k => { if (d[k]) store[k] = d[k]; }); save(); updateBadge(); renderStats(); alert('导入成功'); } catch (e) { alert('文件格式不对'); } });
      return;
    } else return;
    save(); applyOpts();
  });
  document.addEventListener('keydown', ev => {
    if (ui.view !== 'practice' || !Q || $('#pQuiz').hidden) return;
    if (ev.key === 'Enter' && Q.answered) { ev.preventDefault(); nextQ(); }
    else if (!Q.answered && /^[1-4]$/.test(ev.key)) { const b = $$('#pCard .opt')[+ev.key - 1]; if (b) b.click(); }
  });

  /* ---------------- 启动 ---------------- */
  applyOpts(); updateBadge();
  const h = location.hash.slice(1).split('/');
  if (h[0] === 'lesson' && L_BY.has(h[1])) { ui.lesson = h[1]; ui.course = L_BY.get(h[1]).course; show('lesson', false); }
  else if (h[0] === 'compare') { if (h[1]) ui.lecture = h[1]; show('compare', false); }
  else if (['route', 'lesson', 'conj', 'practice', 'stats'].includes(h[0])) show(h[0], false);
  else show(ui.view || 'route', false);

  // 自检（开发用）：例句里的挖空标记、对照引用
  if (/debug/.test(location.search)) {
    SENTS.forEach(s => { if (!targets(s.text).length) console.log('无挖空', s.key, s.text); });
  }
})();
