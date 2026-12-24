// The cast: ready looks for puppet(). Make a new one by copying the closest and changing a few keys:
// { skin, lower ('tiger' or a colour), trim, crown ('kirita' | 'jata' | 'bun' | 'female' | 'horns' | none), crownCol,
//   hairCol, hair ('long'), halo, haloCol, tilak ('shaiva' | 'vaishnava' | 'dot'), thirdEye, snake, beads, beard
//   (true | 'dark'), moustache, fangs, demon, female, sari, top, tiara, child, feather, arms4 ([[sh, el], ...]), arms4h
//   (items in those hands), earring (false), thread (false), seed }
import { SKIN } from './puppet.js';

export const SHIVA = { skin: SKIN.ash, lower: 'tiger', crown: 'jata', hair: 'long', halo: true, tilak: 'shaiva', thirdEye: true, snake: true, beads: true, seed: 3 };
export const VISHNU = { skin: SKIN.blue, lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', halo: true, tilak: 'vaishnava', arms4: [[-150, -25]], arms4h: ['chakra'], seed: 5 };
export const KRISHNA = { skin: SKIN.blue, lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', feather: true, halo: true, tilak: 'vaishnava', seed: 7 };
export const RAMA = { skin: '#3F7BB0', lower: '#E7B22E', trim: '#2F7A4A', crown: 'kirita', halo: true, tilak: 'vaishnava', seed: 9 };
export const YAMA = { skin: SKIN.dark, lower: '#7E1F1E', trim: '#D8A23A', crown: 'kirita', crownCol: '#B0402A', moustache: true, seed: 11 };
export const INDRA = { skin: SKIN.fair, lower: '#3B7A9E', trim: '#E3A93A', crown: 'kirita', moustache: true, seed: 13 };
export const SAGE = { skin: SKIN.brown, lower: '#EDE3C6', trim: '#C9763A', crown: 'bun', beard: true, tilak: 'shaiva', beads: true, seed: 15 };
export const BOY = { skin: '#D49B63', lower: '#E2782B', trim: '#F0C048', crown: 'bun', child: true, tilak: 'shaiva', beads: true, seed: 17 };
export const MOTHER = { skin: SKIN.brown, female: true, sari: '#2F7A5A', top: '#B8322C', crown: 'female', tilak: 'dot', seed: 19 };
export const PARVATI = { skin: SKIN.fair, female: true, sari: '#C0302E', top: '#2F7A4A', crown: 'female', tiara: true, tilak: 'dot', halo: true, seed: 21 };
export const LAKSHMI = { skin: SKIN.fair, female: true, sari: '#D6542E', top: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', halo: true, seed: 23 };
export const KING = { skin: SKIN.fair, lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', moustache: true, seed: 25 };
export const ASURA = { skin: SKIN.demon, lower: '#3D2A5A', trim: '#C9A23A', crown: 'horns', moustache: true, fangs: true, demon: true, seed: 27 };
export const VILLAGER = { skin: SKIN.brown, lower: '#E8DCC0', trim: '#B8572E', crown: 'bun', seed: 29 };

// ---------- phase 1: the most-told stories ----------
export const GANESHA = { face: 'elephant', skin: '#E0915A', build: 'belly', lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', halo: true, tilak: 'shaiva', earring: false, arms: [[150, -30, 'axe'], [-150, -20, 'noose']], seed: 31 };
export const HANUMAN = { face: 'monkey', skin: '#D9813A', mask: '#F0C890', build: 'broad', lower: '#C0302E', trim: '#E3A93A', shortDhoti: true, crown: 'kirita', tail: true, tilak: 'vaishnava', thread: true, seed: 33 };
export const BRAHMA = { skin: '#E0A050', heads: 3, headGap: 92, headsFlip: true, lower: '#EDE3C6', trim: '#C0302E', crown: 'kirita', beard: true, old: true, halo: true, tilak: 'vaishnava', beads: true, arms: [[150, -20, 'book'], [-150, -20, 'mala']], seed: 35 };
export const DURGA = { skin: '#E8B060', female: true, sari: '#C0302E', top: '#E3A93A', crown: 'kirita', halo: true, tilak: 'dot', thirdEye: true,
  arms: [[175, -10, 'trishul'], [142, -20, 'chakra'], [112, -30, 'conch'], [-110, -30, 'khadga'], [-140, -20, 'bow'], [-170, -10, 'lotus']], seed: 37 };
export const KALI = { skin: '#2E3654', female: true, sari: '#C0302E', top: '#7A1F1E', plainSari: true, crown: 'wild', tongue: true, fierce: true, thirdEye: true, garland: '#C0302E', halo: true, haloCol: '#E8602E', arms: [[160, -20, 'khadga'], [-140, -20, 'flower']], seed: 39 };
export const SARASWATI = { skin: SKIN.fair, female: true, sari: '#F2EEE2', top: '#E3A93A', trim: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', halo: true, arms: [[150, -20, 'book'], [-150, -20, 'mala']], seed: 41 };
export const NARADA = { skin: SKIN.fair, lower: '#E8862E', trim: '#F0C048', crown: 'bun', tilak: 'vaishnava', beads: true, seed: 43 };
export const SHANI = { skin: '#2E3654', lower: '#1F2E5A', trim: '#B8B8C8', crown: 'kirita', crownCol: '#9A9AB0', moustache: true, halo: true, haloCol: '#7A86B0', seed: 45 };
export const SITA = { skin: SKIN.fair, female: true, sari: '#E7B22E', top: '#C0302E', trim: '#2F7A4A', crown: 'female', tiara: true, tilak: 'dot', seed: 47 };
export const LAKSHMANA = { skin: '#E0A86E', lower: '#E7B22E', trim: '#C0302E', crown: 'kirita', tilak: 'vaishnava', quiver: true, seed: 49 };
export const RAVANA = { skin: '#3E5A8A', heads: 10, headGap: 62, build: 'broad', lower: '#7A1F3A', trim: '#E3A93A', crown: 'kirita', moustache: true, fierce: true, tilak: 'shaiva',
  arms: [[165, -15, 'sword'], [130, -25, 'axe'], [-120, -20, 'bow'], [-155, -25, 'gada']], seed: 51 };
export const KUMBHAKARNA = { skin: '#6A4A3A', build: 'belly', lower: '#3D5A3A', trim: '#C9A23A', crown: 'wild', crownCol: '#C9A23A', moustache: true, fangs: true, demon: true, seed: 53 };
export const MAHISHASURA = { face: 'buffalo', skin: '#3A3440', build: 'broad', lower: '#7A1F1E', trim: '#E3A93A', demon: true, thread: false, seed: 55 };
export const NARASIMHA = { face: 'lion', skin: '#E0A050', maneCol: '#C8742A', crown: 'kirita', lower: '#E7B22E', trim: '#C0302E', claws: true, halo: true, tilak: 'vaishnava', arms: [[150, -20, 'chakra'], [-150, -20, 'conch']], seed: 57 };
export const PRAHLAD = { skin: '#D49B63', lower: '#E7B22E', trim: '#C0302E', crown: 'bun', child: true, tilak: 'vaishnava', beads: true, seed: 59 };
export const HIRANYAKASHIPU = { skin: SKIN.violet, build: 'broad', lower: '#1F3A5A', trim: '#E3A93A', crown: 'kirita', crownCol: '#B0402A', moustache: true, fangs: true, demon: true, fierce: true, seed: 61 };
export const KANSA = { skin: SKIN.brown, lower: '#3A1F4A', trim: '#E3A93A', crown: 'kirita', crownCol: '#9A4A2E', moustache: true, fierce: true, seed: 63 };
export const KARTIKEYA = { skin: '#E0A86E', heads: 3, headGap: 84, headsFlip: true, lower: '#C0302E', trim: '#E3A93A', crown: 'kirita', halo: true, tilak: 'shaiva', seed: 65 };
export const GARUDA = { face: 'eagle', skin: '#E0A050', wings: true, wingCol: '#D84A2E', crown: 'kirita', lower: '#E7B22E', trim: '#2F7A4A', beak: '#E8B83A', seed: 67 };

// ---------- phase 2: the other gods and avatars ----------
export const SURYA = { skin: '#E8A83A', lower: '#C0302E', trim: '#E3A93A', crown: 'kirita', halo: true, haloCol: '#F6A83A', haloSize: 1.25, tilak: 'vaishnava', armor: true, armorGlow: true, seed: 71 };
export const CHANDRA = { skin: SKIN.white, lower: '#EDE3C6', trim: '#8AA6C8', crown: 'kirita', crownCol: '#D8D3C4', moon: true, halo: true, haloCol: '#DDE6F0', tilak: 'dot', seed: 73 };
export const AGNI = { skin: SKIN.red, heads: 2, headGap: 78, headsFlip: true, lower: '#E8862E', trim: '#C0302E', crown: 'flame', beard: 'dark', halo: true, haloCol: '#F2803A', seed: 75 };
export const VAYU = { skin: '#7FA8C8', lower: '#E8E0C8', trim: '#6A8AA8', crown: 'kirita', crownCol: '#C9C2AE', moustache: true, seed: 77 };
export const VARUNA = { skin: '#3E7AA8', lower: '#2E6B7A', trim: '#E3A93A', crown: 'kirita', moustache: true, halo: true, haloCol: '#9FC8D8', seed: 79 };
export const KUBERA = { skin: SKIN.fair, build: 'belly', lower: '#E7B22E', trim: '#2F7A4A', crown: 'kirita', moustache: true, garland: '#F2C04E', seed: 81 };
export const KAMADEVA = { skin: '#5E9A6A', lower: '#E88DA2', trim: '#E3A93A', crown: 'kirita', garland: '#E88DA2', seed: 83 };
export const GANGA = { skin: SKIN.fair, female: true, sari: '#7FB7D8', top: '#F2EEE2', trim: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', halo: true, haloCol: '#BFE0F0', seed: 85 };
export const RADHA = { skin: SKIN.fair, female: true, sari: '#C0302E', top: '#E3A93A', trim: '#E3A93A', crown: 'female', tiara: true, veil: '#E8862E', tilak: 'dot', seed: 87 };
export const BALARAMA = { skin: '#EAD8B8', lower: '#1F3A7A', trim: '#E3A93A', crown: 'kirita', tilak: 'vaishnava', garland: '#F2EEE2', seed: 89 };
export const SATI = { skin: SKIN.fair, female: true, sari: '#E8862E', top: '#C0302E', crown: 'female', tiara: true, tilak: 'dot', halo: true, seed: 91 };
export const VIRABHADRA = { skin: '#3A3A5A', lower: 'tiger', crown: 'wild', crownCol: '#E3A93A', thirdEye: true, fierce: true, fangs: true, moustache: true, beads: true, build: 'broad',
  arms: [[172, -10, 'trishul'], [140, -20, 'khadga'], [-115, -20, 'bow'], [-150, -20, 'damaru']], seed: 93 };
export const BHAIRAVA = { skin: '#2E3654', lower: 'tiger', crown: 'wild', thirdEye: true, fierce: true, fangs: true, moustache: true, beads: true, snake: true, tilak: 'shaiva', arms: [[150, -20, 'damaru'], [-150, -20, 'noose']], seed: 95 };
export const ANNAPURNA = { skin: SKIN.fair, female: true, sari: '#E7B22E', top: '#C0302E', trim: '#C0302E', crown: 'female', tiara: true, tilak: 'dot', halo: true, seed: 97 };
export const DHANVANTARI = { skin: SKIN.blue, lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', halo: true, tilak: 'vaishnava', arms: [[150, -20, 'conch'], [-150, -20, 'chakra']], seed: 99 };
export const MOHINI = { skin: SKIN.fair, female: true, sari: '#7A2E8A', top: '#E3A93A', trim: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', garland: '#F2EEE2', seed: 101 };
// the avatars of Vishnu
export const VARAHA = { face: 'boar', skin: '#6A7A8A', build: 'broad', lower: '#E7B22E', trim: '#C0302E', crown: 'kirita', halo: true, arms: [[150, -20, 'chakra'], [-150, -20, 'conch']], seed: 103 };
export const VAMANA = { skin: '#3F6FB0', lower: '#EDE3C6', trim: '#C9763A', crown: 'shikha', child: true, tilak: 'vaishnava', beads: true, seed: 105 };
export const PARASHURAMA = { skin: '#C98C57', lower: '#E8862E', trim: '#8A5A2C', crown: 'jata', plain: true, beard: 'dark', build: 'broad', tilak: 'shaiva', beads: true, quiver: true, seed: 107 };
export const MATSYA = { skin: SKIN.blue, lower: 'fish', fishCol: '#4E8FA8', crown: 'kirita', halo: true, tilak: 'vaishnava', arms: [[150, -20, 'chakra'], [-150, -20, 'conch']], seed: 109 };
export const KURMA = { skin: SKIN.blue, lower: 'tortoise', crown: 'kirita', halo: true, tilak: 'vaishnava', arms: [[150, -20, 'chakra'], [-150, -20, 'conch']], seed: 111 };
export const KALKI = { skin: '#3F7BB0', lower: '#E7B22E', trim: '#2F7A4A', crown: 'kirita', armor: '#D8D3C4', tilak: 'vaishnava', seed: 113 };

// ---------- phase 2: the villains ----------
export const MEGHNAD = { skin: '#4A5A7A', lower: '#2E1F4A', trim: '#E3A93A', crown: 'kirita', crownCol: '#C9A23A', moustache: true, fierce: true, quiver: true, seed: 115 };
export const SHURPANAKHA = { skin: SKIN.deepbrown, female: true, sari: '#4E2A5A', top: '#7A1F1E', plainSari: true, crown: 'wild', fangs: true, demon: true, claws: true, seed: 117 };
export const TATAKA = { skin: '#4E3A30', female: true, sari: '#3D5A3A', top: '#5A2A1F', plainSari: true, crown: 'wild', fangs: true, demon: true, fierce: true, claws: true, garland: '#8A6A44', seed: 119 };
export const MARICHA = { skin: '#6A4A3A', lower: '#5A2A1F', trim: '#C9A23A', crown: 'wild', moustache: true, fangs: true, demon: true, seed: 121 };
export const VIBHISHANA = { skin: '#4F6E8A', lower: '#E7B22E', trim: '#2F7A4A', crown: 'kirita', moustache: true, tilak: 'vaishnava', beads: true, seed: 123 };
export const HIRANYAKSHA = { skin: '#5A3A2E', build: 'broad', lower: '#3A1F4A', trim: '#C9A23A', crown: 'horns', moustache: true, fangs: true, demon: true, fierce: true, seed: 125 };
export const RAKTABEEJA = { skin: '#8B2A2A', build: 'broad', lower: '#2E1F1E', trim: '#C9A23A', crown: 'horns', crownCol: '#3A1F1E', moustache: true, fangs: true, demon: true, fierce: true, seed: 127 };
export const SHUMBHA = { skin: '#3E5A4A', build: 'broad', lower: '#5A1F2E', trim: '#E3A93A', crown: 'kirita', crownCol: '#B0402A', moustache: true, fangs: true, demon: true, seed: 129 };
export const NISHUMBHA = { skin: '#5A4A6A', lower: '#1F3A5A', trim: '#E3A93A', crown: 'kirita', crownCol: '#8A6A2A', moustache: true, fangs: true, demon: true, seed: 131 };
export const MADHU = { skin: '#7A5A2E', build: 'broad', lower: '#3D2A5A', trim: '#C9A23A', crown: 'wild', moustache: true, fangs: true, demon: true, seed: 133 };
export const KAITABHA = { skin: '#4A6A3A', build: 'broad', lower: '#5A2A1F', trim: '#C9A23A', crown: 'wild', hairCol: '#3A2A1A', moustache: true, fangs: true, demon: true, seed: 135 };
export const BHASMASURA = { skin: '#6A3A2A', lower: '#2E3A2E', trim: '#C9A23A', crown: 'wild', moustache: true, fangs: true, demon: true, beads: true, seed: 137 };
export const TARAKASURA = { skin: '#3A4A6A', build: 'broad', lower: '#5A2A2A', trim: '#E3A93A', crown: 'kirita', crownCol: '#5A3A3A', armor: '#9A9AB0', moustache: true, fangs: true, demon: true, seed: 139 };
export const TRIPURASURA = { skin: '#5A3A5A', lower: '#2E2A4A', trim: '#E3A93A', crown: 'kirita', crownCol: '#9A6A2A', moustache: true, fangs: true, demon: true, seed: 141 };
export const ANDHAKA = { skin: '#2E2A3A', build: 'broad', lower: '#5A1F1E', trim: '#C9A23A', crown: 'horns', blind: true, fangs: true, demon: true, moustache: true, seed: 143 };
export const JALANDHAR = { skin: '#2E5A8A', lower: '#1F3A5A', trim: '#E3A93A', crown: 'kirita', crownCol: '#C9A23A', moustache: true, fierce: true, seed: 145 };
export const PUTANA = { skin: SKIN.fair, female: true, sari: '#2F7A5A', top: '#C0302E', crown: 'female', tilak: 'dot', seed: 147 };   // in disguise, as a nurse
export const PUTANA_TRUE = { skin: '#5A4A3A', female: true, sari: '#3A2A2A', top: '#5A2A1F', plainSari: true, crown: 'wild', fangs: true, demon: true, fierce: true, claws: true, seed: 147 };
export const NARAKASURA = { skin: '#4A3A2A', build: 'broad', lower: '#5A2A1F', trim: '#E3A93A', crown: 'kirita', crownCol: '#8A2A2A', moustache: true, fangs: true, demon: true, seed: 149 };
export const MAHABALI = { skin: SKIN.brown, lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', moustache: true, garland: '#F2C04E', tilak: 'shaiva', seed: 151 };
export const SHUKRACHARYA = { skin: SKIN.fair, lower: '#F2F0E6', trim: '#C9763A', crown: 'bun', beard: true, old: true, oneEye: true, beads: true, tilak: 'shaiva', seed: 153 };
export const RAHU = { headOnly: true, skin: '#3A3A5A', crown: 'kirita', crownCol: '#6A6A8A', moustache: true, fangs: true, demon: true, fierce: true, seed: 155 };
export const KETU = { skin: '#4A4A5A', lower: 'serpent', snakeCol: '#3A4A3A', hood: 5, crown: 'kirita', crownCol: '#6A6A8A', moustache: true, seed: 157 };
export const HOLIKA = { skin: '#7A4A2E', female: true, sari: '#5A2A4A', top: '#7A1F1E', crown: 'female', flowers: false, veil: '#C9763A', demon: true, fierce: true, seed: 159 };

// ---------- phase 3: devotees ----------
export const DHRUVA = { skin: '#D49B63', lower: '#E7B22E', trim: '#2F7A4A', crown: 'bun', child: true, tilak: 'vaishnava', beads: true, seed: 161 };
export const NACHIKETA = { skin: '#C98C57', lower: '#EDE3C6', trim: '#C9763A', crown: 'shikha', child: true, tilak: 'shaiva', beads: true, seed: 163 };
export const SUDAMA = { skin: SKIN.brown, build: 'thin', lower: '#E8DCC0', trim: '#8A6A44', crown: 'shikha', tilak: 'vaishnava', beads: true, seed: 165 };
export const SHABARI = { skin: '#7A4A2E', female: true, old: true, sari: '#8A6A44', top: '#6B4A2A', trim: '#C9A070', plainSari: true, crown: 'female', flowers: false, tilak: 'dot', beads: true, necklace: true, seed: 167 };
export const SAVITRI = { skin: SKIN.fair, female: true, sari: '#C0302E', top: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', seed: 169 };
export const SATYAVAN = { skin: SKIN.brown, lower: '#8A6A44', trim: '#C9A070', crown: 'bun', seed: 171 };
export const HARISHCHANDRA = { skin: SKIN.fair, lower: '#2F7A4A', trim: '#E3A93A', crown: 'kirita', moustache: true, tilak: 'shaiva', seed: 173 };
export const MEERA = { skin: SKIN.fair, female: true, sari: '#F2EEE2', top: '#E8862E', trim: '#E8862E', plainSari: true, crown: 'female', veil: '#F2EEE2', tilak: 'vaishnava', beads: true, seed: 175 };
export const YASHODA = { skin: SKIN.brown, female: true, sari: '#E7B22E', top: '#2F7A4A', crown: 'female', tilak: 'dot', seed: 177 };
export const BAL_KRISHNA = { skin: SKIN.blue, lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', feather: true, child: true, tilak: 'vaishnava', seed: 179 };
export const BAL_GANESHA = { face: 'elephant', skin: '#E0915A', child: true, lower: '#E7B22E', trim: '#C23A2E', crown: 'kirita', earring: false, tilak: 'shaiva', seed: 181 };
// ---------- phase 3: the Ramayana ----------
export const DASHARATHA = { skin: SKIN.fair, lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', beard: true, old: true, moustache: true, seed: 183 };
export const KAIKEYI = { skin: SKIN.fair, female: true, sari: '#5A2A6A', top: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', seed: 185 };
export const BHARATA = { skin: '#4A7FB0', lower: 'bark', crown: 'jata', plain: true, tilak: 'vaishnava', beads: true, seed: 187 };
export const SUGRIVA = { face: 'monkey', skin: '#A8743A', mask: '#E8C890', lower: '#2F7A4A', trim: '#E3A93A', shortDhoti: true, crown: 'kirita', tail: true, seed: 189 };
export const VALI = { face: 'monkey', skin: '#C8A04A', mask: '#F0D8A0', build: 'broad', lower: '#C0302E', trim: '#E3A93A', shortDhoti: true, crown: 'kirita', tail: true, garland: '#F2C04E', seed: 191 };
export const JAMBAVAN = { face: 'bear', skin: '#3A2E2A', mask: '#B08A62', beard: true, old: true, lower: '#E7B22E', trim: '#C0302E', crown: 'kirita', seed: 193 };
export const VALMIKI = { skin: SKIN.brown, lower: 'bark', crown: 'bun', beard: true, old: true, beads: true, tilak: 'shaiva', seed: 195 };
// ---------- phase 3: the Mahabharata ----------
export const ARJUNA = { skin: '#D9A06A', lower: '#E7B22E', trim: '#2F7A4A', crown: 'kirita', moustache: true, quiver: true, tilak: 'vaishnava', seed: 197 };
export const BHIMA = { skin: '#B07A4A', build: 'broad', lower: '#C0302E', trim: '#E3A93A', crown: 'kirita', moustache: true, seed: 199 };
export const YUDHISHTHIRA = { skin: SKIN.fair, lower: '#F2EEE2', trim: '#E3A93A', crown: 'kirita', moustache: true, beard: 'dark', tilak: 'vaishnava', seed: 201 };
export const NAKULA = { skin: SKIN.fair, lower: '#2F7A4A', trim: '#E3A93A', crown: 'kirita', seed: 203 };
export const SAHADEVA = { skin: SKIN.fair, lower: '#1F3A7A', trim: '#E3A93A', crown: 'kirita', seed: 205 };
export const DRAUPADI = { skin: SKIN.brown, female: true, sari: '#C0302E', top: '#E3A93A', crown: 'female', tiara: true, tilak: 'dot', seed: 207 };
export const KARNA = { skin: '#D9A06A', lower: '#C0302E', trim: '#E3A93A', crown: 'kirita', armor: true, armorGlow: true, moustache: true, quiver: true, seed: 209 };
export const BHISHMA = { skin: SKIN.fair, lower: '#F2EEE2', trim: '#C9A23A', crown: 'kirita', crownCol: '#D8D3C4', beard: true, old: true, armor: '#D8D3C4', quiver: true, seed: 211 };
export const DRONA = { skin: SKIN.fair, lower: '#E8862E', trim: '#C9A23A', crown: 'bun', beard: true, old: true, tilak: 'shaiva', quiver: true, seed: 213 };
export const DURYODHANA = { skin: SKIN.brown, build: 'broad', lower: '#5A2A6A', trim: '#E3A93A', crown: 'kirita', moustache: true, fierce: true, seed: 215 };
export const SHAKUNI = { skin: SKIN.fair, build: 'thin', lower: '#3A5A3A', trim: '#C9A23A', crown: 'turban', crownCol: '#5A3A6A', moustache: true, beard: 'dark', seed: 217 };
export const GANDHARI = { skin: SKIN.fair, female: true, sari: '#8E2E5A', top: '#E3A93A', crown: 'female', tiara: true, blindfold: true, seed: 219 };
export const DHRITARASHTRA = { skin: SKIN.fair, lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', beard: true, old: true, blind: true, seed: 221 };
export const ASHWATTHAMA = { skin: SKIN.brown, lower: '#E8862E', trim: '#8A5A2C', crown: 'bun', gem: true, moustache: true, quiver: true, seed: 223 };
export const BARBARIK = { skin: SKIN.brown, lower: '#E7B22E', trim: '#C0302E', crown: 'kirita', quiver: true, tilak: 'shaiva', seed: 225 };
export const KUNTI = { skin: SKIN.fair, female: true, sari: '#E8DCC0', top: '#C9763A', trim: '#C9763A', plainSari: true, crown: 'female', flowers: false, veil: '#F2EEE2', tilak: 'dot', seed: 227 };
// ---------- phase 3: the sages, and the rest ----------
export const VISHWAMITRA = { skin: SKIN.brown, lower: '#E8862E', trim: '#8A5A2C', crown: 'jata', plain: true, beard: true, tilak: 'shaiva', beads: true, seed: 229 };
export const VASHISHTHA = { skin: SKIN.fair, lower: '#F2EEE2', trim: '#C9763A', crown: 'bun', beard: true, old: true, tilak: 'shaiva', beads: true, seed: 231 };
export const DURVASA = { skin: SKIN.brown, lower: '#E8862E', trim: '#8A5A2C', crown: 'jata', plain: true, hairCol: '#9A9080', beard: true, fierce: true, tilak: 'shaiva', beads: true, seed: 233 };
export const AGASTYA = { skin: SKIN.brown, build: 'belly', lower: '#EDE3C6', trim: '#C9763A', crown: 'bun', beard: true, old: true, tilak: 'shaiva', beads: true, seed: 235 };
export const BHRIGU = { skin: SKIN.fair, lower: 'bark', crown: 'jata', plain: true, beard: true, old: true, tilak: 'vaishnava', beads: true, seed: 237 };
export const DADHICHI = { skin: SKIN.brown, build: 'thin', lower: 'bark', crown: 'jata', plain: true, beard: true, old: true, tilak: 'shaiva', beads: true, seed: 239 };
export const VYASA = { skin: '#5A3A2A', lower: 'bark', crown: 'jata', plain: true, beard: 'dark', tilak: 'vaishnava', beads: true, seed: 241 };
export const DAKSHA = { skin: SKIN.fair, lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', moustache: true, fierce: true, seed: 243 };
export const DAKSHA_GOAT = { face: 'goat', skin: '#D9CDB4', lower: '#8E2E5A', trim: '#E3A93A', crown: 'kirita', seed: 243 };
export const BHAGIRATHA = { skin: SKIN.fair, lower: '#E8862E', trim: '#E3A93A', crown: 'kirita', beard: 'dark', tilak: 'shaiva', beads: true, seed: 245 };
export const MANU = { skin: SKIN.fair, lower: '#EDE3C6', trim: '#E3A93A', crown: 'kirita', beard: true, old: true, tilak: 'vaishnava', seed: 247 };

// ---------- 2026-12-22: Yama's court, the soul's road, people of today ----------
export const CHITRAGUPTA = { skin: SKIN.brown, lower: '#3D2A5A', trim: '#E3A93A', crown: 'kirita', crownCol: '#C9A23A', moustache: true, tilak: 'shaiva', arms: [[150, -30, 'pen'], [-150, -20, 'book']], seed: 249 };
export const YAMADUTA = { skin: '#2E3654', build: 'broad', lower: '#3A1A1A', trim: '#8A6A3A', crown: 'wild', crownCol: '#3A2A2A', moustache: true, fierce: true, thread: false, seed: 251 };   // Yama's messenger: stern, never gory
export const SOUL = { skin: '#D8E4EE', lower: '#F2F4F8', trim: '#C8D8E8', crown: 'bun', hairCol: '#B8C4D0', thread: false, earring: false, seed: 253 };   // draw inside ghost() for the see-through look
export const TODAY_MAN = { skin: SKIN.brown, lower: '#3A4A6A', trim: '#2A3450', shirt: '#E8E2D4', crown: 'short', thread: false, earring: false, seed: 255 };   // a plain shirt and trousers
export const TODAY_WOMAN = { skin: SKIN.brown, female: true, sari: '#2F6A8A', top: '#E8C870', plainSari: true, crown: 'female', flowers: false, tilak: 'dot', seed: 257 };
