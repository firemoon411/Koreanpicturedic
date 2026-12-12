/* 语法模块的工具函数：注音解析、假名转罗马字、韩语/日语活用引擎、朗读。
 * 不依赖页面，可单独测试（node 中 require 也能用）。 */
(function (root) {
  'use strict';
  const E = {};

  /* ---------- 文本格式 ----------
   * 汉字{假名}  注音；[ ... ] 挖空目标；日语用空格分词组 */
  const RUBY = /([々一-鿿豈-﫿]+)\{([^}]+)\}/g;
  E.stripBrackets = s => String(s).replace(/[\[\]]/g, '');
  /* 只留汉字（朗读、显示用） */
  E.plain = s => E.stripBrackets(s).replace(RUBY, '$1');
  /* 全部换成假名（罗马字、比较用） */
  E.kana = s => E.stripBrackets(s).replace(RUBY, '$2');
  /* 日语去掉词组间空格；韩语保留 */
  E.joinJa = s => String(s).replace(/ (?=[^\s])/g, '').replace(/\s+/g, '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  E.esc = esc;
  /* 生成 HTML：ruby 注音，[目标] 高亮 */
  E.rubyHtml = function (s, opt) {
    opt = opt || {};
    let t = esc(s);
    t = t.replace(RUBY, (m, a, b) => opt.noRuby ? a : `<ruby>${a}<rt>${b}</rt></ruby>`);
    if (opt.blank) t = t.replace(/\[([^\]]*)\]/g, '<span class="blank">＿＿＿</span>');
    else if (opt.hl === false) t = t.replace(/[\[\]]/g, '');
    else t = t.replace(/\[([^\]]*)\]/g, '<mark>$1</mark>');
    return t;
  };
  E.jaHtml = (s, opt) => E.rubyHtml(E.joinJa(s), opt);

  /* ---------- 假名 → 罗马字（平文式） ---------- */
  const K2R = {
    'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o', 'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
    'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so', 'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
    'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no', 'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho',
    'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo', 'や': 'ya', 'ゆ': 'yu', 'よ': 'yo',
    'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro', 'わ': 'wa', 'ゐ': 'i', 'ゑ': 'e', 'を': 'o', 'ん': 'n',
    'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go', 'ざ': 'za', 'じ': 'ji', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo',
    'だ': 'da', 'ぢ': 'ji', 'づ': 'zu', 'で': 'de', 'ど': 'do', 'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo',
    'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po', 'ゔ': 'vu',
    'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o'
  };
  const YOON = { 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' };
  const kata2hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  E.romaji = function (src) {
    const s = kata2hira(E.joinJa(E.kana(src)));
    let out = '';
    // 以原来的空格分词组，判断助词 は・へ
    const parts = E.kana(src).trim().split(/\s+/).map(kata2hira);
    parts.forEach((p, pi) => {
      let r = '';
      for (let i = 0; i < p.length; i++) {
        const c = p[i], n = p[i + 1];
        if (c === 'っ') { const nx = K2R[n] || ''; r += nx ? (nx.startsWith('ch') ? 't' : nx[0]) : ''; continue; }
        if (c === 'ー') { const m = r.match(/[aeiou]$/); r += m ? m[0] : '-'; continue; }
        if (n && YOON[n] && K2R[c]) {
          let base = K2R[c];
          if (/^(shi|chi|ji)$/.test(base)) r += base.slice(0, -1) + YOON[n];
          else r += base.slice(0, -1) + 'y' + YOON[n];
          i++; continue;
        }
        if (n && /[ぁぃぅぇぉ]/.test(n) && K2R[c]) {
          const base = K2R[c], sv = K2R[n];
          r += (/^(shi|chi|ji)$/.test(base) ? base.slice(0, -1) : /^[aiueo]$/.test(base) ? 'w' : base === 'fu' ? 'f' : base === 'tsu' ? 'ts' : base.slice(0, -1)) + sv;
          i++; continue;
        }
        if (c === 'ん' && n && /[あいうえおやゆよ]/.test(n)) { r += "n'"; continue; }
        if (K2R[c] !== undefined) r += K2R[c];
        else if (/[。、！？!?.,「」『』（）()…：:・\-〜～]/.test(c)) r += ({ '。': '.', '、': ',', '！': '!', '？': '?', '「': '"', '」': '"', '（': '(', '）': ')', '…': '...', '：': ':', '・': ' ' }[c] || c);
        else r += c;
      }
      // 词组末尾的 は/へ 是助词
      r = r.replace(/ha([.,!?"]*)$/, (m, t) => p.length > 1 && !/こんにちは|こんばんは/.test(p) ? ' wa' + t : (p.length > 1 ? 'wa' + t : m));
      r = r.replace(/he([.,!?"]*)$/, (m, t) => p.length > 1 ? ' e' + t : m);
      if (/を[。、！？]*$/.test(p) && p.length > 1) r = r.replace(/o([.,!?"]*)$/, ' o$1');
      out += (out ? ' ' : '') + r;
    });
    void s;
    return out.replace(/\s+([.,!?])/g, '$1').replace(/,(?=\S)/g, ', ');
  };

  /* ---------- 韩文字母 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const dec = ch => { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return null; return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 }; };
  const com = (cho, jung, jong) => String.fromCharCode(0xAC00 + cho * 588 + jung * 28 + (jong || 0));
  const J = ch => JUNG.indexOf(ch), JG = ch => JONG.indexOf(ch);
  E.hasBatchim = w => { const d = dec(String(w).trim().slice(-1)); return !!(d && d.jong); };
  E.hangulDec = dec;

  /* 助词按收音选择：pick('책', '은', '는') */
  E.pick = (w, withB, without) => E.hasBatchim(w) ? withB : without;

  /* ---------- 韩语活用 ----------
   * v: 原形（…다），irr: '' | 'ㄹ' | '으' | 'ㅂ' | 'ㄷ' | 'ㅅ' | '르' | 'ㅎ' */
  function setLast(stem, fn) { const d = dec(stem.slice(-1)); const n = fn(d); return stem.slice(0, -1) + n; }
  function bright(stem) {
    // 从后往前找第一个非 ㅡ 元音判断阴阳（하다 另算）
    for (let i = stem.length - 1; i >= 0; i--) {
      const d = dec(stem[i]); if (!d) continue;
      const v = JUNG[d.jung];
      if (v === 'ㅡ' && !d.jong && i === stem.length - 1 && stem.length > 1) continue;
      return v === 'ㅏ' || v === 'ㅗ' || v === 'ㅑ' || v === 'ㅘ';
    }
    return false;
  }
  /* 连用形（아/어 形） */
  function infinitive(stem, irr) {
    const last = stem.slice(-1);
    const d = dec(last);
    if (stem.endsWith('하')) return stem.slice(0, -1) + '해';
    if (irr === 'ㅂ') {
      const base = setLast(stem, x => com(x.cho, x.jung, 0));
      const wa = /^(돕|곱)$/.test(stem.slice(-1)) || stem === '돕' || stem === '곱';
      return base + (wa ? '와' : '워');
    }
    if (irr === 'ㄷ') { stem = setLast(stem, x => com(x.cho, x.jung, JG('ㄹ'))); return stem + (bright(stem) ? '아' : '어'); }
    if (irr === 'ㅅ') { const b = bright(stem); stem = setLast(stem, x => com(x.cho, x.jung, 0)); return stem + (b ? '아' : '어'); }
    if (irr === '르') {
      const prev = stem.slice(0, -1);
      const b = bright(prev || stem);
      const p2 = setLast(prev, x => com(x.cho, x.jung, JG('ㄹ')));
      return p2 + (b ? '라' : '러');
    }
    if (irr === 'ㅎ') {
      return setLast(stem, x => { const v = JUNG[x.jung]; const nv = v === 'ㅑ' ? 'ㅒ' : 'ㅐ'; return com(x.cho, J(nv), 0); });
    }
    if (d && !d.jong && JUNG[d.jung] === 'ㅡ') {
      const b = stem.length > 1 && bright(stem.slice(0, -1));
      return setLast(stem, x => com(x.cho, J(b ? 'ㅏ' : 'ㅓ'), 0));
    }
    if (d && d.jong) return stem + (bright(stem) ? '아' : '어');
    const v = JUNG[d.jung];
    const map = { 'ㅏ': 'ㅏ', 'ㅓ': 'ㅓ', 'ㅐ': 'ㅐ', 'ㅔ': 'ㅔ', 'ㅕ': 'ㅕ', 'ㅗ': 'ㅘ', 'ㅜ': 'ㅝ', 'ㅣ': 'ㅕ', 'ㅚ': 'ㅙ' };
    if (map[v]) return setLast(stem, x => com(x.cho, J(map[v]), 0));
    return stem + '어';
  }
  /* 加「으」类词尾的词干：返回 {s: 词干, eu: 是否需要 으} */
  function euStem(stem, irr) {
    const d = dec(stem.slice(-1));
    if (irr === 'ㅂ') return { s: setLast(stem, x => com(x.cho, x.jung, 0)) + '우', eu: false };
    if (irr === 'ㄷ') return { s: setLast(stem, x => com(x.cho, x.jung, JG('ㄹ'))), eu: true };
    if (irr === 'ㅅ') return { s: setLast(stem, x => com(x.cho, x.jung, 0)), eu: true, keep: true };
    if (irr === 'ㅎ') return { s: setLast(stem, x => com(x.cho, x.jung, 0)), eu: false };
    if (d && d.jong && JONG[d.jong] !== 'ㄹ') return { s: stem, eu: true };
    return { s: stem, eu: false };
  }
  function addJong(s, j) { return setLast(s, x => com(x.cho, x.jung, JG(j))); }
  const isL = stem => { const d = dec(stem.slice(-1)); return d && JONG[d.jong] === 'ㄹ'; };
  const dropL = stem => setLast(stem, x => com(x.cho, x.jung, 0));

  E.KO_FORMS = [
    { id: 'ayo', name: '-아요/어요（日常礼貌）' },
    { id: 'eosseoyo', name: '-았어요/었어요（过去）' },
    { id: 'seumnida', name: '-습니다/ㅂ니다（正式）' },
    { id: 'seyo', name: '-(으)세요（尊敬/请求）' },
    { id: 'go', name: '-고（并列）' },
    { id: 'myeon', name: '-(으)면（如果）' },
    { id: 'aseo', name: '-아서/어서（因为、然后）' },
    { id: 'lgeoyeyo', name: '-(으)ㄹ 거예요（将来/推测）' },
    { id: 'mod', name: '修饰名词（动词 -는 / 形容词 -(으)ㄴ）' },
    { id: 'jiman', name: '-지만（但是）' }
  ];
  E.koConj = function (v, irr, form, isAdj) {
    let stem = v.replace(/다$/, '');
    if (!irr) {
      const d = dec(stem.slice(-1));
      if (d && JONG[d.jong] === 'ㄹ') irr = 'ㄹ';
      else if (d && !d.jong && JUNG[d.jung] === 'ㅡ') irr = '으';
    }
    const inf = () => infinitive(stem, irr);
    const withEu = (tail, tailJong) => {
      // tailJong: 附加在词干末尾的收音（ㄴ/ㄹ），tail: 其后的字
      if (irr === 'ㄹ') {
        if (tailJong) return dropL(stem).replace(/.$/, c => addJong(c, tailJong)) + tail;
        if (/^[세시니]/.test(tail)) return dropL(stem) + tail;
        return stem + tail;
      }
      const e = euStem(stem, irr);
      let s = e.s;
      if (e.eu) s = s + '으';
      if (tailJong) return addJong(s, tailJong) + tail;
      return s + tail;
    };
    switch (form) {
      case 'ayo': return inf() + '요';
      case 'eosseoyo': return addJong(inf(), 'ㅆ') + '어요';
      case 'seumnida': {
        if (irr === 'ㄹ') return addJong(dropL(stem), 'ㅂ') + '니다';
        const d = dec(stem.slice(-1));
        return d && d.jong ? stem + '습니다' : addJong(stem, 'ㅂ') + '니다';
      }
      case 'seyo': return withEu('세요');
      case 'go': return stem + '고';
      case 'jiman': return stem + '지만';
      case 'myeon': return irr === 'ㄹ' ? stem + '면' : withEu('면');
      case 'aseo': return inf() + '서';
      case 'lgeoyeyo': return irr === 'ㄹ' ? stem + ' 거예요' : withEu(' 거예요', 'ㄹ');
      case 'mod': {
        if (!isAdj || /있$|없$/.test(stem)) return (irr === 'ㄹ' ? dropL(stem) : stem) + '는';
        return withEu('', 'ㄴ');
      }
    }
    return v;
  };
  /* 常见错误形式，用来当干扰项 */
  E.koWrong = function (v, irr, form, isAdj) {
    const out = new Set();
    const right = E.koConj(v, irr, form, isAdj);
    if (irr && irr !== '으') out.add(E.koConj(v, 'none', form, isAdj));
    const stem = v.replace(/다$/, '');
    // 元音和谐反了
    if (form === 'ayo' || form === 'eosseoyo' || form === 'aseo') {
      const d = dec(stem.slice(-1));
      if (d && d.jong && !stem.endsWith('하') && !irr) {
        const wrongV = /[아]$/.test(infinitive(stem, irr)) ? '어' : '아';
        const tail = form === 'ayo' ? '요' : form === 'aseo' ? '서' : '';
        out.add(form === 'eosseoyo' ? stem + (wrongV === '아' ? '았어요' : '었어요') : stem + wrongV + tail);
      }
      if (!d.jong) out.add(stem + (form === 'ayo' ? '어요' : form === 'aseo' ? '어서' : '었어요'));
    }
    E.KO_FORMS.forEach(f => { if (f.id !== form) out.add(E.koConj(v, irr, f.id, isAdj)); });
    out.delete(right);
    return [...out].filter(x => x && x !== v);
  };

  /* ---------- 日语活用 ----------
   * v: 原形（可含注音，例 書{か}く），g: 1/2/3 */
  const ROW = {
    'う': ['わ', 'い', 'う', 'え', 'お'], 'く': ['か', 'き', 'く', 'け', 'こ'], 'ぐ': ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
    'す': ['さ', 'し', 'す', 'せ', 'そ'], 'つ': ['た', 'ち', 'つ', 'て', 'と'], 'ぬ': ['な', 'に', 'ぬ', 'ね', 'の'],
    'ぶ': ['ば', 'び', 'ぶ', 'べ', 'ぼ'], 'む': ['ま', 'み', 'む', 'め', 'も'], 'る': ['ら', 'り', 'る', 'れ', 'ろ']
  };
  const TE1 = { 'う': 'って', 'つ': 'って', 'る': 'って', 'む': 'んで', 'ぶ': 'んで', 'ぬ': 'んで', 'く': 'いて', 'ぐ': 'いで', 'す': 'して' };
  E.JA_FORMS = [
    { id: 'masu', name: 'ます形（礼貌）' }, { id: 'nai', name: 'ない形（否定）' }, { id: 'te', name: 'て形' },
    { id: 'ta', name: 'た形（过去）' }, { id: 'kanou', name: '可能形（能……）' }, { id: 'ikou', name: '意向形（……吧）' },
    { id: 'ba', name: '条件形（ば）' }, { id: 'meirei', name: '命令形' }, { id: 'ukemi', name: '被动形' }, { id: 'shieki', name: '使役形' }
  ];
  E.jaConj = function (v, g, form) {
    // サ变
    if (g === 3 && /する$/.test(v)) {
      const p = v.replace(/する$/, '');
      const m = { masu: 'します', nai: 'しない', te: 'して', ta: 'した', kanou: 'できる', ikou: 'しよう', ba: 'すれば', meirei: 'しろ', ukemi: 'される', shieki: 'させる' };
      return p + m[form];
    }
    if (g === 3) { // 来る
      const m = { masu: '来{き}ます', nai: '来{こ}ない', te: '来{き}て', ta: '来{き}た', kanou: '来{こ}られる', ikou: '来{こ}よう', ba: '来{く}れば', meirei: '来{こ}い', ukemi: '来{こ}られる', shieki: '来{こ}させる' };
      return m[form];
    }
    const end = v.slice(-1), base = v.slice(0, -1);
    if (g === 2) {
      const m = { masu: 'ます', nai: 'ない', te: 'て', ta: 'た', kanou: 'られる', ikou: 'よう', ba: 'れば', meirei: 'ろ', ukemi: 'られる', shieki: 'させる' };
      return base + m[form];
    }
    const r = ROW[end];
    if (!r) return v;
    const isIku = /行\{い\}く$|^いく$/.test(v);
    switch (form) {
      case 'masu': return base + r[1] + 'ます';
      case 'nai': return base + r[0] + 'ない';
      case 'te': return base + (isIku ? 'って' : TE1[end]);
      case 'ta': return base + (isIku ? 'った' : TE1[end].replace('て', 'た').replace('で', 'だ'));
      case 'kanou': return base + r[3] + 'る';
      case 'ikou': return base + r[4] + 'う';
      case 'ba': return base + r[3] + 'ば';
      case 'meirei': return base + r[3];
      case 'ukemi': return base + r[0] + 'れる';
      case 'shieki': return base + r[0] + 'せる';
    }
    return v;
  };
  E.jaWrong = function (v, g, form) {
    const out = new Set();
    const right = E.jaConj(v, g, form);
    if (g === 1 && /る$/.test(v)) out.add(E.jaConj(v, 2, form));
    if (g === 2) out.add(E.jaConj(v, 1, form));
    if (g === 1 && form === 'te') { const end = v.slice(-1); const b = v.slice(0, -1); ['って', 'んで', 'いて', 'して'].forEach(t => { if (t !== TE1[end]) out.add(b + t); }); }
    if (g === 1 && form === 'nai' && /う$/.test(v)) out.add(v.slice(0, -1) + 'あない');
    E.JA_FORMS.forEach(f => { if (f.id !== form) out.add(E.jaConj(v, g, f.id)); });
    out.delete(right);
    return [...out];
  };

  /* ---------- 朗读 ---------- */
  let voices = [];
  if (root.speechSynthesis) {
    const lv = () => { voices = speechSynthesis.getVoices(); };
    lv(); speechSynthesis.onvoiceschanged = lv;
  }
  E.speak = function (text, lang, rate) {
    if (!root.speechSynthesis) { alert('当前浏览器不支持语音朗读，请换用 Chrome / Edge / Safari。'); return; }
    let t = lang === 'ja' ? E.joinJa(E.plain(text)) : E.stripBrackets(text);
    t = t.replace(/[A-Z]：|[AB]: /g, ' ').replace(/[（）()]/g, ' ');
    const code = lang === 'ja' ? 'ja-JP' : 'ko-KR';
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = code;
    const v = voices.find(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith(code.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = rate || 0.9;
    speechSynthesis.speak(u);
    return u;
  };

  E.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  root.GE = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
