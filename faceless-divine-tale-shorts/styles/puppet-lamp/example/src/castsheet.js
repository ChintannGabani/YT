// The cast sheet: every ready look in one picture, to check them by eye.  cast.html?phase=1 | 2 | 3 | 0 (the first 15)
//   node tools/capture.mjs stylesheet ../cast-1.png cast.html phase=1
import { setCtx, ctx } from './core/lib.js';
import { puppet } from './core/puppet.js';
import { creature, seatOn, serpent, chariot } from './core/creatures.js';
import * as K from './core/cast.js';
import * as St from './core/stage.js';
import { leather, ellPts } from './core/leather.js';

const ff = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
await document.fonts.load('600 40px Poppins');
const cv = document.getElementById('cv'); setCtx(cv.getContext('2d'));
const q = new URLSearchParams(location.search), phase = q.get('phase') || '1', t = +(q.get('t') || 1.3);
const P = (x, y, s, look, pose = {}, o = {}) => puppet(x, y, s, look, pose, t, o);
const stand = (gy, s, child) => gy - (child ? 300 : 430) * s;
const A = { arm: [70, 30], hand: 'open' }, BL = { arm: [100, 70], hand: 'bless' }, PRAY = { arm: [10, 140], armB: [5, 140], hand: 'pray', handB: 'pray' };

// [English, Hindi, draw(cx, gy, s)]: gy = the cell's floor line, s = a standing puppet's scale
const PHASES = {
  0: [
    ['Shiva', 'शिव', (x, g, s) => P(x, stand(g, s), s, K.SHIVA, { ...BL, armB: [40, 60], holdB: 'trishul' })],
    ['Vishnu', 'विष्णु', (x, g, s) => P(x, stand(g, s), s, K.VISHNU, { ...BL, armB: [40, 50], holdB: 'gada' })],
    ['Krishna', 'कृष्ण', (x, g, s) => P(x, stand(g, s), s, K.KRISHNA, { arm: [95, 100], hold: 'flute', armB: [60, 90], handB: 'open' })],
    ['Rama', 'राम', (x, g, s) => P(x, stand(g, s), s, K.RAMA, { ...BL, armB: [30, 10], holdB: 'bow' })],
    ['Yama', 'यम', (x, g, s) => P(x, stand(g, s), s, K.YAMA, { arm: [70, 30], hold: 'noose', armB: [40, 50], holdB: 'gada' })],
    ['Indra', 'इंद्र', (x, g, s) => P(x, stand(g, s), s, K.INDRA, { arm: [70, 40], hold: 'vajra' })],
    ['Sage', 'ऋषि', (x, g, s) => P(x, stand(g, s), s, K.SAGE, { arm: [60, 50], hold: 'pot' })],
    ['Boy', 'बालक', (x, g, s) => P(x, stand(g, s, true), s, K.BOY, PRAY)],
    ['Mother', 'माता', (x, g, s) => P(x, stand(g, s), s, K.MOTHER, A)],
    ['Parvati', 'पार्वती', (x, g, s) => P(x, stand(g, s), s, K.PARVATI, { ...BL, armB: [30, 40], holdB: 'lotus' })],
    ['Lakshmi', 'लक्ष्मी', (x, g, s) => P(x, stand(g, s), s, K.LAKSHMI, { ...BL, armB: [30, 40], holdB: 'lotus' })],
    ['King', 'राजा', (x, g, s) => P(x, stand(g, s), s, K.KING, A)],
    ['Asura', 'असुर', (x, g, s) => P(x, stand(g, s), s, K.ASURA, { arm: [80, 20], hold: 'gada' })],
    ['Villager', 'ग्रामीण', (x, g, s) => P(x, stand(g, s), s, K.VILLAGER, A)],
  ],
  1: [
    ['Ganesha + mouse', 'गणेश', (x, g, s) => { creature('mouse', x + 120 * s / 0.36, g, s * 0.75, t, { modak: true, flip: true }); P(x - 20, stand(g, s), s, K.GANESHA, { ...BL, armB: [40, 70], holdB: 'modak' }); }],
    ['Hanuman', 'हनुमान', (x, g, s) => P(x + 20, stand(g, s), s, K.HANUMAN, { arm: [150, 20], hand: 'open', hold: 'hill', armB: [20, 30], holdB: 'gada' })],
    ['Brahma + swan', 'ब्रह्मा', (x, g, s) => { creature('swan', x + 70, g, s * 0.9, t, { flip: true }); P(x - 30, stand(g, s), s, K.BRAHMA, { ...BL, armB: [40, 60], holdB: 'pot' }); }],
    ['Durga on lion', 'दुर्गा', (x, g, s) => { const m = s * 1.1; creature('lion', x + 10, g, m, t); const [wx, wy] = seatOn('lion', x + 10, g, m, s * 0.8); P(wx, wy, s * 0.8, K.DURGA, { seat: 'cross', ...BL, armB: [60, 30], holdB: 'khadga' }); }],
    ['Kali', 'काली', (x, g, s) => P(x, stand(g, s), s, K.KALI, { ...BL, armB: [40, 40], holdB: 'khadga', eyes: 'wide' })],
    ['Saraswati + peacock', 'सरस्वती', (x, g, s) => { creature('peacock', x + 80, g, s * 0.7, t, { flip: true }); P(x - 20, stand(g, s), s, K.SARASWATI, { arm: [70, 40], hold: 'veena', armB: [40, 40], hand: 'open' }); }],
    ['Narada', 'नारद', (x, g, s) => P(x, stand(g, s), s, K.NARADA, { arm: [60, 60], hold: 'veena', armB: [40, 30], holdB: 'mala', talk: 1 })],
    ['Shani on crow', 'शनि', (x, g, s) => { const m = s * 2.3; creature('crow', x + 10, g, m, t); const [wx, wy] = seatOn('crow', x + 10, g, m, s * 0.8); P(wx, wy, s * 0.8, K.SHANI, { seat: 'cross', arm: [60, 20], hold: 'sword', armB: [40, 40], holdB: 'bow' }); }],
    ['Sita', 'सीता', (x, g, s) => P(x, stand(g, s), s, K.SITA, { arm: [60, 50], hold: 'lotus', armB: [20, 20], hand: 'open' })],
    ['Lakshmana', 'लक्ष्मण', (x, g, s) => P(x, stand(g, s), s, K.LAKSHMANA, { arm: [80, 10], hold: 'bow', armB: [30, 40], holdB: 'arrow' })],
    ['Ravana', 'रावण', (x, g, s) => P(x + 20, stand(g, s * 0.92), s * 0.92, K.RAVANA, { arm: [80, 20], hold: 'sword', armB: [40, 40], holdB: 'trishul', eyes: 'wide' })],
    ['Kumbhakarna', 'कुंभकर्ण', (x, g, s) => P(x, stand(g, s * 1.05), s * 1.05, K.KUMBHAKARNA, { arm: [30, 40], hold: 'gada', armB: [20, 20], eyes: 'closed' })],
    ['Mahishasura', 'महिषासुर', (x, g, s) => P(x, stand(g, s), s, K.MAHISHASURA, { arm: [90, 10], hold: 'sword', armB: [40, 30], holdB: 'gada' })],
    ['Narasimha', 'नरसिंह', (x, g, s) => P(x, stand(g, s), s, K.NARASIMHA, { arm: [100, 40], hand: 'fist', armB: [70, 40] })],
    ['Prahlad', 'प्रह्लाद', (x, g, s) => P(x, stand(g, s, true), s, K.PRAHLAD, { ...PRAY, eyes: 'closed' })],
    ['Hiranyakashipu', 'हिरण्यकशिपु', (x, g, s) => P(x, stand(g, s), s, K.HIRANYAKASHIPU, { arm: [100, 10], hold: 'gada', armB: [40, 40], eyes: 'wide' })],
    ['Kansa', 'कंस', (x, g, s) => P(x, stand(g, s), s, K.KANSA, { arm: [90, 10], hold: 'sword', armB: [30, 40] })],
    ['Krishna on Kaliya', 'कालिया', (x, g, s) => { const [hx, hy] = serpent(x, g, s * 0.85, t, { heads: 5, col: '#2E5A6A', fierce: true }); P(hx, hy - 420 * s * 0.52, s * 0.52, K.KRISHNA, { arm: [120, 60], hand: 'open', armB: [60, 90], hold: 'flute', walk: 0.6 }); }],
    ['Kartikeya on peacock', 'कार्तिकेय', (x, g, s) => { const m = s * 1.15; creature('peacock', x + 20, g, m, t, { fan: true }); const [wx, wy] = seatOn('peacock', x + 20, g, m, s * 0.85); P(wx, wy, s * 0.85, K.KARTIKEYA, { seat: 'cross', arm: [60, 10], hold: 'spear', ...{ hand: 'fist' }, armB: [40, 60], handB: 'bless' }); }],
    ['Garuda', 'गरुड़', (x, g, s) => P(x, kneelY(g, s), s, K.GARUDA, { seat: 'kneel', arm: [62, 48], armB: [55, 40], hand: 'pray', handB: 'pray' })],
    ['Lion (Durga)', 'सिंह', (x, g, s) => creature('lion', x + 10, g, s * 1.35, t)],
    ['Crow (Shani)', 'कौआ', (x, g, s) => creature('crow', x + 20, g, s * 3, t)],
    ['Peacock', 'मोर', (x, g, s) => creature('peacock', x + 110, g, s * 1.3, t)],
    ['Mouse (Ganesha)', 'मूषक', (x, g, s) => creature('mouse', x - 20, g, s * 2.6, t, { modak: true })],
    ['Swan (Brahma)', 'हंस', (x, g, s) => creature('swan', x + 20, g, s * 2.1, t)],
  ],
  2: [
    ['Surya in his chariot', 'सूर्य', (x, g, s) => { const c = chariot(x - 130, g, s * 1.1, t, { horses: 7, horseCol: ['#F2E2B8', '#E8C88A'], flag: 'sun', col: '#C9963E', move: true }); P(c.stand[0], c.stand[1] - 430 * s * 0.62, s * 0.62, K.SURYA, { arm: [60, 60], hold: 'lotus', armB: [40, 60], holdB: 'lotus' }); }, 2],
    ['Chandra', 'चंद्र', (x, g, s) => P(x, stand(g, s), s, K.CHANDRA, { ...BL, armB: [40, 50], holdB: 'gada' })],
    ['Agni', 'अग्नि', (x, g, s) => P(x, stand(g, s), s, K.AGNI, { arm: [80, 30], hold: 'ladle', armB: [50, 60], holdB: 'fire', handB: 'open' })],
    ['Vayu', 'वायु', (x, g, s) => P(x, stand(g, s), s, K.VAYU, { arm: [40, 30], hold: 'flag', armB: [30, 40], walk: 0.6 })],
    ['Varuna', 'वरुण', (x, g, s) => P(x, stand(g, s), s, K.VARUNA, { arm: [70, 30], hold: 'noose', armB: [40, 50], holdB: 'pot' })],
    ['Kubera', 'कुबेर', (x, g, s) => P(x, stand(g, s), s, K.KUBERA, { arm: [60, 60], hold: 'moneypot', armB: [30, 40], hand: 'fist' })],
    ['Kamadeva + parrot', 'कामदेव', (x, g, s) => { creature('parrot', x + 100, g - 10, s * 1.4, t, { flip: true }); P(x - 20, stand(g, s), s, K.KAMADEVA, { arm: [90, 0], hold: 'canebow', armB: [60, 80], hand: 'fist' }); }],
    ['Ganga on makara', 'गंगा', (x, g, s) => { const m = s * 0.72; creature('makara', x + 10, g, m, t); const [wx, wy] = seatOn('makara', x + 10, g, m, s * 0.85); P(wx, wy, s * 0.85, K.GANGA, { seat: 'cross', arm: [60, 60], hold: 'kalash', armB: [40, 50], holdB: 'lotus' }); }],
    ['Radha', 'राधा', (x, g, s) => P(x, stand(g, s), s, K.RADHA, { arm: [60, 50], hold: 'flower', armB: [20, 20], hand: 'open' })],
    ['Balarama', 'बलराम', (x, g, s) => P(x, stand(g, s), s, K.BALARAMA, { arm: [40, 20], hold: 'plough', armB: [30, 40], holdB: 'gada' })],
    ['Sati', 'सती', (x, g, s) => P(x, stand(g, s), s, K.SATI, { ...PRAY })],
    ['Virabhadra', 'वीरभद्र', (x, g, s) => P(x, stand(g, s), s, K.VIRABHADRA, { arm: [100, 10], hold: 'sword', armB: [40, 40], holdB: 'gada', eyes: 'wide' })],
    ['Kaal Bhairava + dog', 'काल भैरव', (x, g, s) => { creature('dog', x + 90, g, s * 0.95, t, { flip: true }); P(x - 20, stand(g, s), s, K.BHAIRAVA, { arm: [40, 30], hold: 'trishul', armB: [40, 40], eyes: 'wide' }); }],
    ['Annapurna', 'अन्नपूर्णा', (x, g, s) => P(x, stand(g, s), s, K.ANNAPURNA, { arm: [70, 40], hold: 'ladle', armB: [50, 60], holdB: 'foodbowl' })],
    ['Varaha lifts the earth', 'वराह', (x, g, s) => P(x, stand(g, s), s, K.VARAHA, { arm: [165, 10], hold: 'earth', hand: 'open', armB: [40, 40], holdB: 'gada' })],
    ['Vamana', 'वामन', (x, g, s) => P(x, stand(g, s, true), s, K.VAMANA, { arm: [40, 20], hold: 'umbrella', armB: [30, 40], holdB: 'pot' })],
    ['Parashurama', 'परशुराम', (x, g, s) => P(x, stand(g, s), s, K.PARASHURAMA, { arm: [40, 40], hold: 'axe', armB: [30, 20], holdB: 'bow' })],
    ['Matsya', 'मत्स्य', (x, g, s) => P(x, g - 450 * s, s, K.MATSYA, { ...BL, armB: [40, 50], holdB: 'gada' })],
    ['Kurma', 'कूर्म', (x, g, s) => P(x, g - 270 * s, s, K.KURMA, { ...BL, armB: [40, 50], holdB: 'gada' })],
    ['Kalki on his horse', 'कल्कि', (x, g, s) => { const m = s * 0.85; creature('horse', x - 20, g, m, t, { walk: 0.5 }); const [wx, wy] = seatOn('horse', x - 20, g, m, s * 0.8); P(wx, wy, s * 0.8, K.KALKI, { seat: 'kneel', arm: [150, 20], hold: 'sword', armB: [60, 40] }); }],
    ['Dhanvantari', 'धन्वंतरि', (x, g, s) => P(x, stand(g, s), s, K.DHANVANTARI, { arm: [60, 60], hold: 'amrit', armB: [40, 50], holdB: 'lotus' })],
    ['Mohini', 'मोहिनी', (x, g, s) => P(x, stand(g, s), s, K.MOHINI, { arm: [60, 60], hold: 'amrit', armB: [20, 20], hand: 'open' })],
    ['Meghnad', 'मेघनाद', (x, g, s) => P(x, stand(g, s), s, K.MEGHNAD, { arm: [80, 10], hold: 'bow', armB: [30, 40], holdB: 'arrow' })],
    ['Shurpanakha', 'शूर्पणखा', (x, g, s) => P(x, stand(g, s), s, K.SHURPANAKHA, { arm: [100, 20], hand: 'open', armB: [30, 40] })],
    ['Tataka', 'ताड़का', (x, g, s) => P(x, stand(g, s * 1.1), s * 1.1, K.TATAKA, { arm: [120, 30], hand: 'open', armB: [60, 40], eyes: 'wide' })],
    ['Maricha + golden deer', 'मारीच', (x, g, s) => { creature('deer', x + 70, g, s * 0.75, t, { flip: true }); P(x - 40, stand(g, s), s, K.MARICHA, A); }],
    ['Vibhishana', 'विभीषण', (x, g, s) => P(x, stand(g, s), s, K.VIBHISHANA, PRAY)],
    ['Hiranyaksha', 'हिरण्याक्ष', (x, g, s) => P(x, stand(g, s), s, K.HIRANYAKSHA, { arm: [100, 10], hold: 'gada', armB: [40, 40] })],
    ['Raktabeeja (and his copies)', 'रक्तबीज', (x, g, s) => { for (const [dx, d] of [[-90, 0.5], [90, 0.5], [-45, 0.3], [45, 0.3]]) P(x + dx, stand(g, s * 0.9), s * 0.9, K.RAKTABEEJA, { arm: [90, 10], hold: 'sword' }, { dark: d, seed: 200 + dx }); P(x, stand(g, s), s, K.RAKTABEEJA, { arm: [90, 10], hold: 'sword', armB: [40, 40], eyes: 'wide' }); }],
    ['Shumbha and Nishumbha', 'शुंभ-निशुंभ', (x, g, s) => { P(x - 70, stand(g, s), s, K.NISHUMBHA, { arm: [90, 10], hold: 'sword' }, { dark: 0.15 }); P(x + 40, stand(g, s), s, K.SHUMBHA, { arm: [100, 10], hold: 'gada', armB: [40, 40] }); }],
    ['Madhu and Kaitabha', 'मधु-कैटभ', (x, g, s) => { P(x - 70, stand(g, s), s, K.KAITABHA, { arm: [90, 10], hold: 'gada' }, { dark: 0.15 }); P(x + 40, stand(g, s), s, K.MADHU, { arm: [100, 10], hold: 'gada', armB: [40, 40] }); }],
    ['Bhasmasura', 'भस्मासुर', (x, g, s) => P(x, stand(g, s), s, K.BHASMASURA, { arm: [150, 10], hand: 'open', hold: 'fire', armB: [40, 40] })],
    ['Tarakasura', 'तारकासुर', (x, g, s) => P(x, stand(g, s), s, K.TARAKASURA, { arm: [90, 10], hold: 'sword', armB: [40, 40], holdB: 'gada' })],
    ['Tripurasura + the 3 cities', 'त्रिपुरासुर', (x, g, s) => { for (const [dx, dy] of [[-120, -290], [0, -330], [120, -290]]) { leather(ellPts(x + dx, g + dy, 70, 18, 16), { col: '#9A8AA8', edge: 3, holes: 0 }); St.palace(x + dx, g + dy, 0.12, { lit: true, t }); } P(x, stand(g, s * 0.72), s * 0.72, K.TRIPURASURA, { arm: [90, 10], hold: 'sword', armB: [40, 40] }); }],
    ['Andhaka (blind)', 'अंधक', (x, g, s) => P(x, stand(g, s), s, K.ANDHAKA, { arm: [80, 10], hold: 'gada', armB: [40, 40] })],
    ['Jalandhar', 'जालंधर', (x, g, s) => P(x, stand(g, s), s, K.JALANDHAR, { arm: [90, 10], hold: 'sword', armB: [40, 40] })],
    ['Putana (disguise / true form)', 'पूतना', (x, g, s) => { P(x - 70, stand(g, s), s, K.PUTANA_TRUE, { arm: [110, 30], hand: 'open' }, { dark: 0.2 }); P(x + 50, stand(g, s), s, K.PUTANA, A); }],
    ['Bakasura (crane)', 'बकासुर', (x, g, s) => creature('crane', x - 30, g, s * 1.3, t, { open: true })],
    ['Narakasura', 'नरकासुर', (x, g, s) => P(x, stand(g, s), s, K.NARAKASURA, { arm: [100, 10], hold: 'gada', armB: [40, 40] })],
    ['Vritra', 'वृत्र', (x, g, s) => serpent(x - 20, g, s * 1.25, t, { heads: 3, col: '#4A3A5A', belly: '#C9A070', fierce: true })],
    ['Mahabali', 'महाबली', (x, g, s) => P(x, stand(g, s), s, K.MAHABALI, { arm: [70, 50], hold: 'kalash', armB: [30, 40] })],
    ['Shukracharya', 'शुक्राचार्य', (x, g, s) => P(x, stand(g, s), s, K.SHUKRACHARYA, { arm: [60, 50], hold: 'pot', armB: [30, 40], holdB: 'mala' })],
    ['Rahu and Ketu', 'राहु-केतु', (x, g, s) => { P(x + 60, g - 640 * s, s * 0.9, K.RAHU, { eyes: 'wide' }); P(x - 60, g - 360 * s, s * 0.9, K.KETU, { arm: [80, 10], hold: 'sword' }); }],
    ['Holika', 'होलिका', (x, g, s) => P(x, stand(g, s), s, K.HOLIKA, { arm: [60, 40], hand: 'open', armB: [30, 30] })],
    ['Indra on Airavata', 'ऐरावत', (x, g, s) => { const m = s * 0.6; creature('elephant', x - 10, g, m, t); const [wx, wy] = seatOn('elephant', x - 10, g, m, s * 0.75); P(wx, wy, s * 0.75, K.INDRA, { seat: 'cross', arm: [80, 30], hold: 'vajra' }); }],
    ['Kamadhenu', 'कामधेनु', (x, g, s) => creature('cow', x - 20, g, s * 0.95, t, { divine: true })],
    ['Vishnu on Sheshnaag', 'शेषनाग', (x, g, s) => { const [sx, sy] = serpent(x + 20, g, s * 0.75, t, { kind: 'bed', heads: 7 }); P(sx + 10, sy - 110 * s * 0.62, s * 0.62, K.VISHNU, { seat: 'cross', ...BL }); }],
    ['The churning: Kurma, Mandara, Vasuki', 'समुद्र मंथन', (x, g, s) => { const m = s * 1.55; creature('tortoise', x, g, m, t, { mountain: true }); const y0 = g - 330 * m;
      P(x + 300, stand(g, s * 0.7), s * 0.7, K.INDRA, { arm: [80, 10], armB: [70, 20], hand: 'fist', handB: 'fist', lean: 10 }, { flip: true });
      P(x - 300, stand(g, s * 0.7), s * 0.7, K.ASURA, { arm: [80, 10], armB: [70, 20], hand: 'fist', handB: 'fist', lean: -10 });
      serpent(0, 0, s * 1.3, t, { kind: 'rope', path: [[x + 250, y0 + 120], [x + 120, y0 + 40], [x, y0], [x - 130, y0 + 30], [x - 230, y0 + 90], [x - 270, y0 + 30]] }); }, 2],
  ],
  3: [
    ['Dhruva', 'ध्रुव', (x, g, s) => P(x, stand(g, s, true), s, K.DHRUVA, { ...PRAY, eyes: 'closed' })],
    ['Nachiketa', 'नचिकेता', (x, g, s) => P(x, stand(g, s, true), s, K.NACHIKETA, { arm: [80, 20], hand: 'open', talk: 1 })],
    ['Sudama', 'सुदामा', (x, g, s) => P(x, stand(g, s), s, K.SUDAMA, { arm: [50, 50], hold: 'bundle', armB: [20, 20] })],
    ['Shabari', 'शबरी', (x, g, s) => P(x, stand(g, s), s, K.SHABARI, { arm: [60, 50], hold: 'berries', armB: [20, 20], hand: 'open' })],
    ['Savitri and Satyavan', 'सावित्री-सत्यवान', (x, g, s) => { P(x - 60, stand(g, s), s, K.SATYAVAN, { arm: [30, 20], hold: 'axe' }, { dark: 0.1 }); P(x + 60, stand(g, s), s, K.SAVITRI, PRAY, { flip: true }); }],
    ['Harishchandra', 'हरिश्चंद्र', (x, g, s) => P(x, stand(g, s), s, K.HARISHCHANDRA, { ...BL })],
    ['Meera', 'मीरा', (x, g, s) => P(x, stand(g, s), s, K.MEERA, { arm: [70, 40], hold: 'veena', armB: [40, 40], hand: 'open', eyes: 'closed' })],
    ['Yashoda and Bal Krishna', 'यशोदा', (x, g, s) => { P(x - 40, stand(g, s), s, K.YASHODA, { arm: [80, 40], hand: 'open', armB: [40, 60], holdB: 'pot' }); P(x + 80, stand(g, s, true), s, K.BAL_KRISHNA, { arm: [100, 60], hand: 'open', walk: 0.5 }, { flip: true }); }],
    ['Bal Ganesha', 'बाल गणेश', (x, g, s) => P(x, stand(g, s, true), s, K.BAL_GANESHA, { arm: [60, 60], hold: 'modak', armB: [30, 30] })],
    ['Dasharatha', 'दशरथ', (x, g, s) => P(x, stand(g, s), s, K.DASHARATHA, { arm: [70, 30], hand: 'open', armB: [20, 20] })],
    ['Kaikeyi', 'कैकेयी', (x, g, s) => P(x, stand(g, s), s, K.KAIKEYI, { arm: [100, 20], hand: 'open', armB: [30, 40] })],
    ['Bharata with the sandals', 'भरत', (x, g, s) => P(x, stand(g, s), s, K.BHARATA, { arm: [150, 30], hold: 'paduka', hand: 'open', armB: [150, 30], handB: 'open' })],
    ['Jatayu', 'जटायु', (x, g, s) => creature('vulture', x, g - 60, s * 1.05, t, { crown: true, fly: true })],
    ['Sugriva', 'सुग्रीव', (x, g, s) => P(x, stand(g, s), s, K.SUGRIVA, { arm: [80, 20], hand: 'open', armB: [30, 30], holdB: 'gada' })],
    ['Vali', 'वाली', (x, g, s) => P(x, stand(g, s), s, K.VALI, { arm: [100, 10], hold: 'gada', armB: [30, 30] })],
    ['Jambavan', 'जाम्बवान', (x, g, s) => P(x, stand(g, s), s, K.JAMBAVAN, { arm: [60, 40], hold: 'gada', armB: [30, 30], talk: 1 })],
    ['Valmiki', 'वाल्मीकि', (x, g, s) => P(x, kneelY(g, s) - 0, s, K.VALMIKI, { seat: 'cross', arm: [60, 60], hold: 'book', armB: [40, 50], holdB: 'scroll' })],
    ['Arjuna', 'अर्जुन', (x, g, s) => P(x, stand(g, s), s, K.ARJUNA, { arm: [80, 10], hold: 'bow', armB: [30, 40], holdB: 'arrow' })],
    ['Bhima', 'भीम', (x, g, s) => P(x, stand(g, s * 1.05), s * 1.05, K.BHIMA, { arm: [150, 20], hold: 'gada', armB: [30, 30] })],
    ['Yudhishthira', 'युधिष्ठिर', (x, g, s) => P(x, stand(g, s), s, K.YUDHISHTHIRA, { ...BL, armB: [30, 40], holdB: 'spear' })],
    ['Nakula and Sahadeva', 'नकुल-सहदेव', (x, g, s) => { P(x - 60, stand(g, s), s, K.SAHADEVA, { arm: [60, 30], hold: 'sword' }, { dark: 0.1 }); P(x + 50, stand(g, s), s, K.NAKULA, { arm: [60, 30], hold: 'sword' }); }],
    ['Draupadi', 'द्रौपदी', (x, g, s) => P(x, stand(g, s), s, K.DRAUPADI, { ...PRAY, eyes: 'closed' })],
    ['Karna', 'कर्ण', (x, g, s) => P(x, stand(g, s), s, K.KARNA, { arm: [80, 10], hold: 'bow', armB: [30, 40], holdB: 'arrow' })],
    ['Bhishma', 'भीष्म', (x, g, s) => P(x, stand(g, s), s, K.BHISHMA, { arm: [40, 10], hold: 'bow', armB: [30, 40] })],
    ['Drona', 'द्रोण', (x, g, s) => P(x, stand(g, s), s, K.DRONA, { arm: [40, 10], hold: 'bow', armB: [30, 40], holdB: 'arrow' })],
    ['Duryodhana', 'दुर्योधन', (x, g, s) => P(x, stand(g, s), s, K.DURYODHANA, { arm: [100, 10], hold: 'gada', armB: [30, 30] })],
    ['Shakuni', 'शकुनि', (x, g, s) => P(x, stand(g, s), s, K.SHAKUNI, { arm: [60, 60], hold: 'dice', hand: 'open', armB: [20, 20] })],
    ['Gandhari', 'गांधारी', (x, g, s) => P(x, stand(g, s), s, K.GANDHARI, PRAY)],
    ['Dhritarashtra', 'धृतराष्ट्र', (x, g, s) => P(x, stand(g, s), s, K.DHRITARASHTRA, { arm: [60, 30], hand: 'open', armB: [20, 20] })],
    ['Ashwatthama', 'अश्वत्थामा', (x, g, s) => P(x, stand(g, s), s, K.ASHWATTHAMA, { arm: [80, 10], hold: 'sword', armB: [30, 40], holdB: 'bow' })],
    ['Barbarik', 'बर्बरीक', (x, g, s) => P(x, stand(g, s), s, K.BARBARIK, { arm: [60, 60], hold: 'arrows3', armB: [30, 20], holdB: 'bow' })],
    ['Kunti', 'कुंती', (x, g, s) => P(x, stand(g, s), s, K.KUNTI, { arm: [70, 30], hand: 'open', armB: [20, 20] })],
    ['Vishwamitra', 'विश्वामित्र', (x, g, s) => P(x, stand(g, s), s, K.VISHWAMITRA, { ...BL, armB: [30, 40], holdB: 'pot' })],
    ['Vashishtha', 'वशिष्ठ', (x, g, s) => P(x, stand(g, s), s, K.VASHISHTHA, { arm: [60, 50], hold: 'mala', armB: [30, 40], holdB: 'pot' })],
    ['Durvasa (the angry sage)', 'दुर्वासा', (x, g, s) => P(x, stand(g, s), s, K.DURVASA, { arm: [110, 20], hand: 'open', armB: [30, 40], holdB: 'pot', eyes: 'wide' })],
    ['Agastya', 'अगस्त्य', (x, g, s) => P(x, stand(g, s * 0.9), s * 0.9, K.AGASTYA, { arm: [60, 50], hold: 'pot', armB: [30, 40] })],
    ['Bhrigu', 'भृगु', (x, g, s) => P(x, stand(g, s), s, K.BHRIGU, { ...BL, armB: [30, 40], holdB: 'mala' })],
    ['Dadhichi', 'दधीचि', (x, g, s) => P(x, kneelY(g, s), s, K.DADHICHI, { seat: 'cross', ...PRAY, eyes: 'closed' })],
    ['Ved Vyasa', 'वेदव्यास', (x, g, s) => P(x, kneelY(g, s), s, K.VYASA, { seat: 'cross', arm: [60, 60], hold: 'book', armB: [40, 50], holdB: 'mala', talk: 1 })],
    ['Daksha (and after)', 'दक्ष', (x, g, s) => { P(x - 60, stand(g, s), s, K.DAKSHA, { arm: [100, 20], hand: 'open' }, { dark: 0.15 }); P(x + 60, stand(g, s), s, K.DAKSHA_GOAT, PRAY); }],
    ['Bhagiratha', 'भगीरथ', (x, g, s) => P(x, stand(g, s), s, K.BHAGIRATHA, { ...PRAY, eyes: 'closed' })],
    ['Manu', 'मनु', (x, g, s) => P(x, stand(g, s), s, K.MANU, { arm: [60, 50], hold: 'kalash', armB: [30, 40] })],
    ['The Gita: Krishna drives, Arjuna listens', 'गीता', (x, g, s) => { const c = chariot(x - 150, g, s * 1.05, t, { horses: 4, horseCol: '#F2ECDC', flag: 'monkey' }); P(c.stand[0], c.stand[1] - 430 * s * 0.6, s * 0.6, K.ARJUNA, { ...PRAY, head: 6 }); P(c.drive[0] + 20, c.drive[1] - 110 * s * 0.6, s * 0.6, K.KRISHNA, { seat: 'cross', arm: [100, 60], hand: 'bless', armB: [70, 30], talk: 1 }, { flip: true }); }, 2],
  ],
};
function kneelY(g, s) { return g - 156 * s; }

const L = PHASES[phase] || [], slots = L.reduce((n, e) => n + (e[3] || 1), 0), cols = slots > 25 ? 6 : 5, top = 190, cw = 2160 / cols, ch = cols === 6 ? 470 : 534;
const pos = []; { let c = 0, r = 0; for (const e of L) { const sp = e[3] || 1; if (c + sp > cols) { c = 0; r++; } pos.push([c, r, sp]); c += sp; } }
const rows = pos.length ? pos[pos.length - 1][1] + 1 : 1; cv.height = top + rows * ch + 20;
ctx.fillStyle = '#120804'; ctx.fillRect(0, 0, 2160, cv.height);
ctx.font = '72px Yatra'; ctx.fillStyle = '#F2C26A'; ctx.textAlign = 'center';
ctx.fillText(`Puppet Lamp · ${phase === '0' ? 'the first cast' : 'new cast, phase ' + phase} · ${L.length} pictures`, 1080, 110);
ctx.font = '600 30px Poppins'; ctx.fillStyle = '#C9A070'; ctx.fillText('every figure is drawn by the kit (no AI pictures) · lamp-lit leather, punched holes, jointed arms', 1080, 160);
L.forEach(([en, hi, draw], i) => {
  const [c0, r0, sp] = pos[i], cx = c0 * cw, cy = top + r0 * ch, cwi = cw * sp;
  ctx.save(); ctx.beginPath(); ctx.rect(cx + 6, cy + 6, cwi - 12, ch - 12); ctx.clip();
  const g = ctx.createRadialGradient(cx + cwi / 2, cy + ch * 0.42, 20, cx + cwi / 2, cy + ch * 0.5, ch * 0.75);
  g.addColorStop(0, '#F9DFA6'); g.addColorStop(0.5, '#E9A956'); g.addColorStop(1, '#5A2A0E');
  ctx.fillStyle = g; ctx.fillRect(cx, cy, cwi, ch);
  const gy = cy + ch - 100;
  ctx.fillStyle = 'rgba(40,16,4,0.35)'; ctx.fillRect(cx, gy, cwi, 4);
  draw(cx + cwi / 2, gy, cols === 6 ? 0.275 : 0.31);
  ctx.restore();
  ctx.fillStyle = 'rgba(18,8,4,0.78)'; ctx.fillRect(cx + 6, cy + ch - 84, cwi - 12, 78);
  ctx.textAlign = 'center'; ctx.font = '40px Yatra'; ctx.fillStyle = '#F7D58A'; ctx.fillText(hi, cx + cwi / 2, cy + ch - 44);
  ctx.font = '600 24px Poppins'; ctx.fillStyle = '#E8C08A'; ctx.fillText(en, cx + cwi / 2, cy + ch - 14);
  ctx.strokeStyle = '#6A3A14'; ctx.lineWidth = 3; ctx.strokeRect(cx + 6, cy + 6, cwi - 12, ch - 12);
});
window.OP = { ready: true };
