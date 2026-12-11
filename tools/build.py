"""Build words.js for the site from words.tsv (hand-transcribed from the book)."""
import json, re, sys, unicodedata
import pykakasi, hanja, opencc
from korean_romanizer.romanizer import Romanizer

import os
HERE = os.path.dirname(os.path.abspath(__file__))
W = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'words.tsv')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'data', 'words.js')
VENDOR = os.path.join(HERE, 'vendor')  # optional: npm pack emojilib@4 unicode-emoji-json, extracted here

kks = pykakasi.kakasi()
jp2t = opencc.OpenCC('jp2t')
t2s = opencc.OpenCC('t2s')

CJK = re.compile(r'[一-鿿豈-﫿]')
HANGUL = re.compile(r'[가-힣]')
KATA = re.compile(r'^[゠-ヿー・\s（）()A-Za-z0-9/、]+$')

cats = {}
for line in open(os.path.join(HERE, 'cats.tsv'), encoding='utf8'):
    i, zh, ko, en = line.rstrip('\n').split('\t')
    cats[int(i)] = dict(id=int(i), zh=zh, ko=ko, en=en)
subs = []
for line in open(os.path.join(HERE, 'subcats.tsv'), encoding='utf8'):
    p, c, zh, ko, en = line.rstrip('\n').split('\t')
    subs.append(dict(page=int(p), cat=int(c), zh=zh, ko=ko, en=en))
subs.sort(key=lambda s: s['page'])

SUB_EMOJI = {
 '달력':'📅','날씨':'⛅','상태·성질 묘사':'⚖️','색깔':'🎨','위치 및 방향':'🧭','숫자':'🔢','물건을 세는 단위':'📦','시간':'⏰','화폐':'💰',
 '얼굴':'🙂','신체와 기관':'🫀','나이':'🎂','가족':'👪','사람의 일생':'🎓','느낌 표현 1':'😊','느낌 표현 2':'😌',
 '의류 1':'👕','의류 2':'🧥','속옷':'🩲','신발':'👟','모자, 가방':'👜','액세서리':'💍','화장품':'💄','의복·액세서리 관련 동사구':'👔','세탁':'🧺',
 '야채':'🥬','과일':'🍎','생선 및 해산물':'🐟','육류':'🥩','음료':'🥤','전통차와 술':'🍵','한식':'🍲','분식':'🍢','중식':'🥟','일식':'🍣','양식':'🍝',
 '과자류':'🍪','식료품':'🛒','패스트푸드':'🍔','김치 담그기':'🥬','상차림':'🥢','식당':'🍽️',
 '주거 형태':'🏠','주방':'🍳','거실':'🛋️','침실':'🛏️','욕실':'🛁','청소 용구':'🧹','공구':'🔨',
 '교실':'🏫','학교 시설':'🏫','도서관':'📚','시험':'📝','한국의 학제':'🎒',
 '사무실 1':'🏢','사무실 2':'📎','전화':'☎️','컴퓨터':'💻','E-mail':'📧','공장':'🏭',
 '병원':'🏥','증상 및 질병':'🤒','약국 및 응급 처치':'💊','은행':'🏦','우체국':'📮','미용실 / 이발소':'💇','백화점 / 쇼핑센터':'🛍️',
 '버스와 택시':'🚌','지하철':'🚇','교차로':'🚦','교통 표지판':'🚸','자동차 운전':'🚗','자동차 부품':'🚘','공항':'✈️',
 '취미와 놀이':'🎲','스포츠':'⚽','음악':'🎵','미술, 영화와 공연':'🎭','TV와 오디오':'📺','여행':'🧳',
 '나무':'🌳','꽃':'🌸','가축':'🐄','야생 동물':'🦁','새':'🐦','파충류, 양서류, 곤충':'🦎',
 '우주':'🪐','자연':'🏞️','세계':'🌍','행정 구역과 지리':'🗺️','역사와 문화':'🏯','정치와 법률':'⚖️','산업과 경제':'📈','종교':'🛐','군사와 무기':'🪖',
}

# Manual emoji for specific words (by Korean headword); others matched from emojilib by English.
EMOJI = {
 '해 (년)':'🗓️','달 (월)':'🗓️','주말':'🛌','봄':'🌱','여름':'☀️','가을':'🍂','겨울':'⛄','해 (태양)':'☀️','구름':'☁️','안개':'🌫️','비':'🌧️','홍수':'🌊','폭풍':'🌪️','번개':'⚡','눈':'❄️','고드름':'🧊','맑다':'🌞','흐리다':'🌥️','덥다':'🥵',
 '작다':'🐜','크다':'🐘','빠르다':'🐇','느리다':'🐢','무겁다':'🏋️','가볍다':'🪶','비싸다':'💎','싸다':'🏷️','쉽다':'👌','어렵다':'🤯','착하다':'😇','나쁘다':'😈',
 '빨간색':'🟥','노란색':'🟨','파란색':'🟦','초록색':'🟩','검은색':'⬛','흰색 (하얀색)':'⬜','갈색':'🟫','보라색':'🟪','주황색':'🟧','분홍색':'🩷','하늘색':'🩵','회색':'🩶','연두색':'🍏',
 '동':'➡️','서':'⬅️','남':'⬇️','북':'⬆️','위':'⬆️','아래 (밑)':'⬇️','왼쪽':'⬅️','오른쪽':'➡️','앞':'⏩','뒤':'⏪',
 '머리':'🗣️','머리카락':'💇','눈썹':'🤨','코':'👃','입':'👄','귀':'👂','이':'🦷','혀':'👅','입술':'💋','손':'✋','발':'🦶','다리':'🦵','팔':'💪','뼈':'🦴','뇌':'🧠','심장':'🫀','허파 (폐)':'🫁','엄지':'👍','배꼽':'🫃',
 '아기':'👶','소년':'👦','소녀':'👧','여자':'👩','남자':'👨','노인':'🧓','할아버지 (조부)':'👴','할머니 (조모)':'👵','아빠 (아버지)':'👨','엄마 (어머니)':'👩','생일':'🎂','신랑':'🤵','신부':'👰',
 '결혼식':'💒','졸업식':'🎓','장례식':'⚱️','입학식':'🏫',
 '기쁘다':'😄','슬프다':'😢','웃다':'😊','울다':'😭','화나다':'😠','무섭다':'😱','졸리다':'😪','사랑하다':'❤️','피곤하다':'😩','놀랍다':'😲','외롭다':'🥺','부끄럽다':'😳','지루하다':'🥱','행복하다':'🥰',
 '바지':'👖','치마':'👗','원피스':'👗','티셔츠':'👕','넥타이':'👔','양말':'🧦','장갑':'🧤','목도리':'🧣','모자':'🧢','안경':'👓','선글라스':'🕶️','반지':'💍','구두':'👞','하이힐':'👠','부츠':'👢','운동화':'👟','샌들':'👡','가방':'👜','배낭':'🎒','한복':'👘','수영복':'🩱','비옷 (우비)':'🧥','코트':'🧥','립스틱':'💄','향수':'🌸',
 '감자':'🥔','고구마':'🍠','오이':'🥒','호박':'🎃','토마토':'🍅','배추':'🥬','옥수수':'🌽','당근':'🥕','양배추':'🥬','마늘':'🧄','고추':'🌶️','콩':'🫘','양파':'🧅','상추':'🥬',
 '사과':'🍎','배':'🍐','귤':'🍊','오렌지':'🍊','포도':'🍇','딸기':'🍓','수박':'🍉','참외':'🍈','감':'🟠','복숭아':'🍑','레몬':'🍋','바나나':'🍌',
 '문어':'🐙','오징어':'🦑','새우':'🦐','게':'🦀','굴':'🦪','조개':'🐚','장어':'🐍','돼지고기':'🥓','소고기 (쇠고기)':'🥩','닭고기':'🍗','햄':'🍖','소시지':'🌭','베이컨':'🥓',
 '우유':'🥛','커피':'☕','생수':'💧','차':'🍵','녹차':'🍵','홍차':'🫖','맥주':'🍺','소주':'🍶','포도주':'🍷','술':'🍶','팥빙수':'🍧',
 '비빔밥':'🍲','냉면':'🍜','국수':'🍜','라면':'🍜','김밥':'🍙','떡':'🍡','떡볶이':'🍢','만둣국':'🥟','군만두':'🥟','물만두':'🥟','생선 초밥 (스시)':'🍣','생선회':'🍣','우동':'🍜','카레라이스':'🍛','피자':'🍕','샌드위치':'🥪','샐러드':'🥗','스파게티':'🍝','햄버거':'🍔','핫도그':'🌭','프렌치프라이':'🍟','치킨':'🍗','프라이드치킨':'🍗',
 '케이크':'🍰','쿠키':'🍪','빵':'🍞','사탕':'🍬','초콜릿':'🍫','아이스크림':'🍨','쌀':'🌾','두부':'⬜','꿀':'🍯','치즈':'🧀','버터':'🧈','소금':'🧂','김치':'🥬','젓가락':'🥢','숟가락':'🥄','칼':'🔪','접시':'🍽️','밥':'🍚',
 '아파트':'🏢','집':'🏠','계단':'🪜','엘리베이터 (승강기)':'🛗','냉장고':'🧊','전자레인지':'📟','소파':'🛋️','침대':'🛏️','거울':'🪞','시계':'⏰','창문':'🪟','욕조':'🛁','변기':'🚽','칫솔':'🪥','비누':'🧼','샤워기':'🚿','빗자루':'🧹','쓰레기통':'🗑️','망치':'🔨','톱':'🪚','나사':'🔩','드라이버':'🪛','도끼':'🪓',
 '교실':'🏫','선생님':'🧑‍🏫','학생':'🧑‍🎓','책':'📖','공책':'📓','연필':'✏️','볼펜':'🖊️','가위':'✂️','지도':'🗺️','자':'📏','삼각자':'📐','도서관':'📚','사전':'📘','신문':'📰','컴퓨터':'💻','마우스':'🖱️','키보드 (자판)':'⌨️','프린터':'🖨️','전화':'📞','휴대 전화 (핸드폰)':'📱','팩스':'📠','달력':'📅','도장':'🔖',
 '병원':'🏥','의사':'🧑‍⚕️','간호사':'🧑‍⚕️','주사':'💉','체온계':'🌡️','알약':'💊','붕대':'🩹','반창고':'🩹','은행':'🏦','돈':'💰','동전':'🪙','지폐':'💵','신용 카드':'💳','지갑':'👛','우표':'📮','편지':'✉️','봉투':'✉️','소포':'📦','우체통':'📮',
 '버스':'🚌','택시':'🚕','지하철':'🚇','자전거':'🚲','오토바이':'🏍️','비행기':'✈️','신호등':'🚦','승용차':'🚗','화물차':'🚚','주유소':'⛽','공항':'🛫','여권':'🛂','텐트':'⛺','우산':'☂️','사진기':'📷','호텔':'🏨',
 '축구':'⚽','농구':'🏀','야구':'⚾','배구':'🏐','테니스':'🎾','골프':'⛳','수영':'🏊','스키':'⛷️','탁구':'🏓','배드민턴':'🏸','권투':'🥊','볼링':'🎳','태권도':'🥋','유도':'🥋','마라톤':'🏃','금메달':'🥇','은메달':'🥈','동메달':'🥉',
 '피아노':'🎹','바이올린':'🎻','기타':'🎸','드럼':'🥁','트럼펫':'🎺','색소폰':'🎷','북':'🥁','음악':'🎵','영화':'🎬','배우':'🎭','바둑':'⚫','체스':'♟️','낚시':'🎣','독서':'📖','노래':'🎤','댄스':'💃','TV (텔레비전)':'📺','라디오':'📻','헤드폰':'🎧',
 '나무':'🌳','소나무':'🌲','대나무':'🎋','야자수':'🌴','선인장':'🌵','꽃':'🌸','해바라기':'🌻','장미':'🌹','튤립':'🌷','벚꽃':'🌸','잎 (잎사귀)':'🍃','은행나무':'🍂',
 '개':'🐕','강아지':'🐶','소':'🐄','송아지':'🐮','닭':'🐔','병아리':'🐤','말':'🐎','돼지':'🐖','고양이':'🐈','양':'🐑','염소':'🐐','오리':'🦆','토끼':'🐇','호랑이':'🐅','사자':'🦁','늑대':'🐺','여우':'🦊','곰':'🐻','코알라':'🐨','판다':'🐼','코뿔소':'🦏','하마':'🦛','코끼리':'🐘','고릴라':'🦍','원숭이':'🐒','사슴':'🦌','캥거루':'🦘','얼룩말':'🦓','기린':'🦒',
 '새':'🐦','부엉이':'🦉','비둘기':'🕊️','앵무새':'🦜','백조':'🦢','독수리':'🦅','공작':'🦚','펭귄':'🐧','악어':'🐊','개구리':'🐸','뱀':'🐍','도마뱀':'🦎','달팽이':'🐌','나비':'🦋','모기':'🦟','파리':'🪰','벌':'🐝','거미':'🕷️','개미':'🐜','지렁이':'🪱',
 '지구':'🌏','태양':'☀️','달':'🌙','보름달':'🌕','초승달':'🌒','반달':'🌓','토성':'🪐','혜성':'☄️','바다':'🌊','산':'⛰️','화산':'🌋','강':'🏞️','하늘':'🌌','지진':'🫨',
 '중국':'🇨🇳','일본':'🇯🇵','대만':'🇹🇼','미국':'🇺🇸','영국':'🇬🇧','프랑스':'🇫🇷','독일':'🇩🇪','러시아':'🇷🇺','이탈리아':'🇮🇹','스페인':'🇪🇸','캐나다':'🇨🇦','호주 (오스트레일리아)':'🇦🇺','인도':'🇮🇳','베트남':'🇻🇳','몽골':'🇲🇳','태국 (타이)':'🇹🇭','필리핀':'🇵🇭','인도네시아':'🇮🇩','이스라엘':'🇮🇱','터키':'🇹🇷','네덜란드':'🇳🇱','멕시코':'🇲🇽','이집트':'🇪🇬','브라질':'🇧🇷','대한민국':'🇰🇷',
 '경찰관':'👮','판사':'🧑‍⚖️','감옥 (교도소)':'⛓️','교회':'⛪','절':'🛕','십자가':'✝️','군인':'💂','탱크':'🪖','총':'🔫','헬기':'🚁','미사일':'🚀','잠수함':'🛳️',
}

def load_emojilib():
    try:
        d = json.load(open(os.path.join(VENDOR, 'emojilib/dist/emoji-en-US.json')))
        meta = json.load(open(os.path.join(VENDOR, 'unicode-emoji-json/data-by-emoji.json')))
    except Exception:
        return {}
    by_name = {}
    by_kw = {}
    for e, kws in d.items():
        m = meta.get(e)
        if not m or float(m['emoji_version']) > 13.0 or m['group'] in ('Symbols', 'Flags'):
            continue
        name = kws[0].replace('_', ' ')
        by_name.setdefault(name, e)
        by_name.setdefault(m['name'].lower(), e)
    return by_name

EMOJI_BY_NAME = load_emojilib()

def guess_emoji(ko, en, sub_ko):
    if ko in EMOJI:
        return EMOJI[ko]
    base = ko.split(' (')[0]
    if base in EMOJI:
        return EMOJI[base]
    e = en.lower()
    e = re.sub(r'\(.*?\)', '', e).split(',')[0].strip()
    e = re.sub(r'^(to be |to |a |an |the )', '', e).strip()
    if e in EMOJI_BY_NAME:
        return EMOJI_BY_NAME[e]
    if e.endswith('s') and e[:-1] in EMOJI_BY_NAME:
        return EMOJI_BY_NAME[e[:-1]]
    return SUB_EMOJI.get(sub_ko, '📘')

VAR = str.maketrans({'敎':'教','靑':'青','祕':'秘','飮':'飲','內':'内','淸':'清','稅':'税','說':'説','鍊':'練','鷄':'鶏','麪':'麵','齒':'歯','兒':'児','步':'歩','黃':'黄','綠':'緑','溫':'温','德':'徳','郞':'郎','歷':'歴','曆':'暦','盜':'盗','禮':'礼','劍':'剣','醬':'醤','攝':'摂'})

def norm_set(s):
    s = t2s.convert(jp2t.convert(s.translate(VAR)))
    return set(CJK.findall(s))

def ko_roman(s):
    try:
        return re.sub(r'[ln]r', 'll', Romanizer(s).romanize())
    except Exception:
        return ''

def ja_reading(s):
    parts = kks.convert(s)
    hira = ''.join(p['hira'] for p in parts)
    roma = ' '.join(p['hepburn'] for p in parts if p['hepburn'].strip())
    roma = re.sub(r'\s+([)）、/])', r'\1', re.sub(r'([(（/])\s+', r'\1', roma))
    return hira, roma

def hanja_breakdown(ko, hj):
    """Pair each hanja with its Korean sound, e.g. 圖(도)書(서)館(관)."""
    ks = [c for c in ko.split(' (')[0] if HANGUL.match(c)]
    hs = [c for c in hj.split(' (')[0] if CJK.match(c) or HANGUL.match(c)]
    if hj.startswith('(') or len(ks) != len(hs):
        ks = None
    out = []
    i = 0
    for ch in hj:
        if ks is not None and (CJK.match(ch) or HANGUL.match(ch)) and i < len(ks):
            r = ks[i]; i += 1
            out.append(f'{ch}({r})' if CJK.match(ch) else ch)
            continue
        if CJK.match(ch):
            r = hanja.translate(ch, 'substitution')
            out.append(f'{ch}({r})' if r and r != ch else ch)
        elif HANGUL.match(ch):
            out.append(ch)
        else:
            out.append(ch)
    return ''.join(out)

def etymology(w):
    ko, hj, ja, zh, en = w['ko'], w['hanja'], w['ja'], w['zh'], w['en']
    notes = []
    tags = []
    hset = norm_set(hj) if hj else set()
    jset = norm_set(ja)
    zset = norm_set(zh)
    ja_kata = bool(KATA.match(ja.replace(' ', ''))) and not CJK.search(ja)
    if hj.startswith('(') and '(' in ko:
        alias = ko[ko.index('(') + 1:].rstrip(')')
        main = ko.split(' (')[0]
        tags.append('固有词')
        notes.append(f'「{main}」是韩语固有词；括号中的同义词「{alias}」是汉字词 {hj.strip("()")}，逐字读音 {hanja_breakdown(alias, hj.strip("()"))}，多用于书面或正式场合。')
        if hset and hset <= jset:
            tags.append('韩日同源')
            notes.append(f'日语「{ja}」中也有同样的汉字。')
        return tags, ' '.join(notes)
    if hj and hset:
        pure = not HANGUL.search(hj.replace(' ', '').replace('(', '').replace(')', ''))
        if pure:
            tags.append('汉字词')
            notes.append(f'韩语汉字词：{hj}，逐字读音 {hanja_breakdown(ko, hj)}。')
        else:
            tags.append('混合词')
            notes.append(f'由汉字与韩语固有词组合：{hj}（汉字部分读音 {hanja_breakdown(ko, hj)}）。')
        both_j = hset & jset
        both_z = hset & zset
        if hset and hset <= jset:
            tags.append('韩日同源')
            notes.append(f'日语写作「{ja}」，与韩语使用相同的汉字，读音往往相近——可以对照着记。')
        elif both_j:
            notes.append(f'和日语「{ja}」共用汉字「{"".join(sorted(both_j))}」。')
        if hset and hset <= zset:
            tags.append('中韩同源')
            notes.append(f'中文「{zh}」也是同样的汉字，用中文字义即可理解。')
        elif both_z and not hset <= jset:
            notes.append(f'和中文「{zh}」共用汉字「{"".join(sorted(both_z))}」。')
    else:
        if ja_kata and re.search(r'[가-힣]', ko) and re.search(r'[A-Za-z]', en):
            tags.append('外来语')
            notes.append(f'韩语和日语都是外来语（多来自英语 “{en}”），韩语用韩文音译，日语用片假名「{ja}」音译。用英语发音去联想即可。')
        else:
            tags.append('固有词')
            notes.append('韩语固有词（非汉字来源），需要单独记忆。')
            if jset and not ja_kata:
                notes.append(f'日语「{ja}」使用汉字，可借中文字义理解。')
    return tags, ' '.join(notes)

def main():
    words = []
    seen = set()
    for n, line in enumerate(open(W, encoding='utf8')):
        f = line.rstrip('\n').split('\t')
        if len(f) < 5:
            continue
        page, ko, en, zh, ja = f[:5]
        hj = f[5].strip() if len(f) > 5 else ''
        page = int(page)
        key = (ko, ja)
        if key in seen:
            continue
        seen.add(key)
        sub = [s for s in subs if s['page'] <= page][-1]
        ja_h, ja_r = ja_reading(ja)
        w = dict(id=len(words) + 1, p=page, c=sub['cat'], s=subs.index(sub), ko=ko, rr=ko_roman(ko), en=en, zh=zh,
                 ja=ja, jk=ja_h if ja_h != ja else '', jr=ja_r, hanja=hj)
        w['tags'], w['ety'] = etymology(w)
        w['em'] = guess_emoji(ko, en, sub['ko'])
        words.append(w)
    data = dict(cats=list(cats.values()), subs=[dict(id=i, **s) for i, s in enumerate(subs)], words=words)
    with open(OUT, 'w', encoding='utf8') as fo:
        fo.write('// 自动生成：python3 tools/build.py\nwindow.VOCAB = ')
        json.dump(data, fo, ensure_ascii=False, separators=(',', ':'))
        fo.write(';\n')
    from collections import Counter
    c = Counter(t for w in words for t in w['tags'])
    print(len(words), c, file=sys.stderr)
    fb = sum(1 for w in words if w['em'] == SUB_EMOJI.get(subs[w['s']]['ko']))
    print('fallback emoji', fb, file=sys.stderr)

if __name__ == '__main__':
    main()
