// The cards sheet: every scripture and text card (src/core/scripture.js) over a dim stage, drawn as the film draws it
// (after the stage light). A check page for the eye, not for the film.
//   node tools/capture.mjs stylesheet ../cards-sheet.png cards.html                 the Short frame (9:16)
//   node tools/capture.mjs stylesheet ../cards-sheet-long.png cards.html format=long   the 16:9 frame
//   cards.html?big=shloka: one card, full size · &en=1: the English labels
import { setCtx, W, H, CAM, camMatrix, setFormat } from './core/lib.js';
import * as St from './core/stage.js';
import * as Sets from './core/sets.js';
import { stageLight, dustLight, LIT } from './core/light.js';

const ff = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
await Promise.all(['600 40px Poppins', '700 40px Poppins'].map((f) => document.fonts.load(f)));
const q = new URLSearchParams(location.search); if (q.get('format')) setFormat(q.get('format'));
St.setLang(q.has('en') ? { lang: 'en' } : {});
const cv = document.getElementById('cv'), S = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const O = off.getContext('2d');
const t = +(q.get('t') || 2), GY = Sets.GY;

// a stand-in "scan" (our own drawing of a printed page: the sheet must not ship a real scan)
const pc = document.createElement('canvas'); pc.width = 700; pc.height = 1000; const P = pc.getContext('2d');
P.fillStyle = '#EFE6D0'; P.fillRect(0, 0, 700, 1000); P.fillStyle = '#2A2016'; P.font = '600 30px Poppins'; P.textAlign = 'center'; P.fillText('CHAPTER III', 350, 90);
P.font = '22px serif'; P.textAlign = 'left';
for (let i = 0; i < 30; i++) P.fillText('Lorem ipsum dolor sit amet, the text of an old printed book line ' + (i + 1), 50, 160 + i * 27);
const SCAN = pc.toDataURL('image/png'); await St.loadImages([SCAN]);


const CARDS = [
  ['shloka', () => St.shloka('यदा यदा हि धर्मस्य ग्लानिर्भवति भारत।\nअभ्युत्थानमधर्मस्य तदात्मानं सृजाम्यहम्॥', { src: 'भगवद्गीता 4.7', mean: 'जब-जब धर्म की हानि होती है, तब-तब मैं प्रकट होता हूँ।' })],
  ['shloka · writing', () => St.shloka('कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।', { src: 'भगवद्गीता 2.47', u: 0.55, mean: 'कर्म पर ही तुम्हारा अधिकार है', mu: 0 })],
  ['shlokaWords', () => St.shlokaWords([['यदा', 'जब'], ['यदा', 'जब'], ['हि', 'निश्चय ही'], ['धर्मस्य', 'धर्म की'], ['ग्लानिः', 'हानि'], ['भवति', 'होती है'], ['भारत', 'हे अर्जुन']], { src: 'भगवद्गीता 4.7', u: 0.6 })],
  ['page', () => St.page({ title: 'गरुड़ पुराण', ref: 'प्रेतकल्प 3', lines: ['यमदूत आत्मा को यमपुरी ले जाते हैं।', 'मार्ग में वैतरणी नदी पड़ती है।', 'पुण्यात्मा उसे सरलता से पार करते हैं।', 'पापी को कष्ट होता है।'], hl: 1, hk: 0.7, fill: true, num: 42 })],
  ['scan (stand-in)', () => St.scan(SCAN, { hl: [0.07, 0.3, 0.86, 0.06], hk: 1, cap: 'Wilson, Vishnu Purana (1840) · public domain', zoom: 0.3, sound: false })],
  ['steps', () => St.steps(['मृत्यु', 'यमदूत', 'यम मार्ग', 'वैतरणी', 'यम की सभा'], { cur: 2, title: 'आत्मा की यात्रा' })],
  ['bigNumber', () => St.bigNumber('84,00,000', { label: 'योनियाँ', sub: 'पद्म पुराण', u: 1 })],
  ['bigNumber · counting', () => St.bigNumber('4,32,000 वर्ष', { label: 'कलियुग की आयु', u: 0.5 })],
  ['question', () => St.question('मृत्यु के बाद आत्मा 13 दिन कहाँ रहती है?')],
  ['wordWheel', () => St.wordWheel(['सूर्य', 'चंद्र', 'अग्नि', 'वायु', 'आकाश', 'पृथ्वी', 'जल', 'दिन', 'रात'], { centre: 'साक्षी', lit: [2, 5] })],
  ['contrast', () => St.contrast(['धन जोड़ता है', 'क्रोध करता है', 'दूसरों को दोष'], ['दान करता है', 'क्षमा करता है', 'स्वयं को देखता है'], { titles: ['मूर्ख', 'ज्ञानी'], foot: 'विदुर नीति' })],
  ['compass', () => St.compass({ lit: 'S', label: 'यमपुरी के चार द्वार' })],
  ['yugaLine', () => St.yugaLine({ at: 3.6, legs: true, label: 'हम यहाँ हैं' })],
  ['ageClock', () => St.ageClock({ frac: 0.92, label: 'कलियुग: आधी रात से पहले' })],
  ['skyLine', () => St.skyLine({ signs: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या'], bodies: [{ at: 1.5, kind: 'sun', label: 'सूर्य' }, { at: 3.2, kind: 'moon', label: 'चंद्र' }, { at: 4.6, kind: 'planet', label: 'गुरु' }], label: 'कल्कि जन्म का योग' })],
  ['rankList', () => St.rankList(['ब्रह्महत्या', 'चोरी', 'मदिरापान', 'गुरु का अपमान', 'विश्वासघात'], { title: 'पाँच महापाप', hl: 4, num: true, show: 0.85 })],
  ['sourceTree', () => St.sourceTree('महाभारत', ['भगवद्गीता', 'विष्णु सहस्रनाम', 'विदुर नीति', 'हरिवंश'], { hl: 0 })],
  ['lineage', () => St.lineage([{ name: 'शांतनु' }, { name: 'भीष्म', parent: 0 }, { name: 'चित्रांगद', parent: 0 }, { name: 'विचित्रवीर्य', parent: 0 }, { name: 'धृतराष्ट्र', parent: 3 }, { name: 'पांडु', parent: 3, hl: true }, { name: 'विदुर', parent: 3 }])],
  ['mapCard', () => St.mapCard({ places: ['हस्तिनापुर', 'कुरुक्षेत्र', 'मथुरा', 'द्वारका', 'प्रभास'], route: ['मथुरा', 'द्वारका', 'प्रभास'], u: 0.8, hl: 'द्वारका', label: 'कृष्ण की यात्रा' })],
  ['pagesFan', () => St.pagesFan({ label: '18 पुराण', show: 1 })],
  ['mythText', () => St.mythText('यमराज सबको डराते हैं', 'यम धर्मराज हैं: वे न्याय करते हैं', { u: 1 })],
  ['quote', () => St.quote('मैं ही काल हूँ, लोकों का नाश करने वाला', { who: 'श्रीकृष्ण · गीता 11.32' })],
  ['chapter', () => St.chapter(2, 'वैतरणी नदी', {})],
  ['tags · nameBar · chip', () => { St.sourceTag('गरुड़ पुराण · 3.16', {}); St.readTag('ours', {}); St.nameBar('चित्रगुप्त', { sub: 'कर्मों का लेखा रखने वाले' }); St.subChip({}); }],
];
function frame(fn) {
  setCtx(O); O.setTransform(1, 0, 0, 1, 0, 0); O.globalAlpha = 1; O.globalCompositeOperation = 'source-over'; O.fillStyle = '#000'; O.fillRect(0, 0, W, H);
  Object.assign(CAM, { fx: 540, fy: 960, z: 1, r: 0, sx: 0, sy: 0, ox: 0, oy: 0, base: null });
  St.OVER.defer = true; St.OVER.q = []; St.OVER.shot = 0;
  O.save(); O.setTransform(camMatrix(1)); const f = Sets.templeNight(t, { mood: 'night', front: 'none' }); f(); fn(); O.restore();
  const h = LIT.stage || {}; stageLight({ ...h }); LIT.stage = null; dustLight(t);
  St.flushOver();
}
const big = q.get('big');
if (big) {
  cv.width = W; cv.height = H;
  frame(CARDS.find((c) => c[0] === big)[1]); S.drawImage(off, 0, 0);
} else {
  const cw = W > H ? 720 : 400, ch = Math.round(cw * H / W), gap = 16, lab = 50, cols = W > H ? 4 : 6;
  cv.width = cols * cw + (cols + 1) * gap; cv.height = Math.ceil(CARDS.length / cols) * (ch + lab) + gap;
  S.fillStyle = '#120804'; S.fillRect(0, 0, cv.width, cv.height);
  S.font = '600 26px Poppins'; S.textAlign = 'center';
  CARDS.forEach(([name, fn], i) => {
    const x = gap + (i % cols) * (cw + gap), y = gap + Math.floor(i / cols) * (ch + lab);
    try { frame(fn); S.drawImage(off, x, y, cw, ch); } catch (e) { S.fillStyle = '#F33'; S.fillText('ERROR ' + e.message.slice(0, 40), x + cw / 2, y + ch / 2); console.error(name, e); }
    S.fillStyle = '#F2D59A'; S.fillText(name, x + cw / 2, y + ch + 34);
  });
}
window.OP = { ready: true };
