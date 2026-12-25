// The cast: looks for rig.js (person / side / face). All invented everyday people; copy one and change the colours or
// hair for a new character: { ...K.FARMER, col: { ...K.FARMER.col, top: '#4A6A8A' }, seed: 9 }.
// Ghosts and creatures are in creatures.js (they are drawn by their own functions, not by a look).
export const FARMER = { body: 'man', top: 'kurta', hair: 'short', beard: 'stubble', scarf: true, seed: 1,
  col: { skin: '#C3875C', hair: '#1E1A20', top: '#D9A13B', top2: '#E6DAC0', trim: '#9E3A2E', shoe: '#4B3426' } };
export const MOTHER = { body: 'woman', top: 'sari', hair: 'pallu', bindi: true, seed: 2,
  col: { skin: '#B97C52', hair: '#2A2226', top: '#7A2E2A', top2: '#7A2E2A', trim: '#D9A13B', pallu: '#7A2E2A', shoe: '#3A2A20' } };
export const WIFE = { body: 'woman', top: 'sari', hair: 'bun', bindi: true, seed: 3,
  col: { skin: '#C68A5E', hair: '#16121A', top: '#2E6A5A', trim: '#E2B84A', shoe: '#3A2A20' } };
export const GIRL = { body: 'child', top: 'frock', hair: 'braid', seed: 4,
  col: { skin: '#C99064', hair: '#18141A', top: '#C8504A', trim: '#F0D070', shoe: '#5A3A28' } };
export const BOY = { body: 'child', top: 'shirt', hair: 'short', seed: 5,
  col: { skin: '#BE8458', hair: '#18141A', top: '#4A7AB0', top2: '#3A3A48', shoe: '#2A2A2A' } };
export const DADI = { body: 'oldw', top: 'shawl', hair: 'pallu', glasses: true, seed: 6,
  col: { skin: '#B88660', hair: '#D8D4CC', top: '#E6E0D2', trim: '#8A7A6A', pallu: '#E6E0D2', shoe: '#3A2A20' } };
export const DADA = { body: 'old', top: 'kurta', hair: 'bald', beard: 'beard', seed: 7,
  col: { skin: '#B07A52', hair: '#E4E0D8', beardCol: '#E4E0D8', top: '#ECE6D8', top2: '#E0D8C8', shoe: '#4A3426' } };
export const DRIVER = { body: 'man', top: 'vest', hair: 'curly', beard: 'moustache', scarf: true, seed: 8,
  col: { skin: '#A8704A', hair: '#161216', top: '#E8E2D4', top2: '#3A4A6A', trim: '#C83A2A', shoe: '#2A2420' } };
export const CLEANER = { body: 'man', top: 'shirt', hair: 'side', seed: 9,
  col: { skin: '#B47A50', hair: '#1A161A', top: '#6A8A5A', top2: '#4A4A50', shoe: '#2A2420' } };
export const STUDENT = { body: 'man', top: 'shirt', hair: 'side', glasses: true, seed: 10,
  col: { skin: '#C48A60', hair: '#141016', top: '#3A4E7A', top2: '#2A2A34', shoe: '#E8E8E8' } };
export const STUDENT_G = { body: 'woman', top: 'salwar', hair: 'long', seed: 11,
  col: { skin: '#C99468', hair: '#141016', top: '#B04A7A', top2: '#E8DCC8', trim: '#F0E0B0', shoe: '#3A2A2A' } };
export const WATCHMAN = { body: 'man', top: 'uniform', hair: 'cap', beard: 'moustache', seed: 12,
  col: { skin: '#A87450', hair: '#1A161A', top: '#8A7A50', top2: '#7A6A44', cap: '#6A5A38', shoe: '#1A1410' } };
export const NURSE = { body: 'woman', top: 'coat', hair: 'bun', seed: 13,
  col: { skin: '#C08A62', hair: '#16121A', top: '#7AA0B8', top2: '#E8E8E8', shoe: '#E8E8E8' } };
export const DOCTOR = { body: 'man', top: 'coat', hair: 'short', glasses: true, beard: 'moustache', seed: 14,
  col: { skin: '#B88058', hair: '#26202A', top: '#5A7A9A', top2: '#3A3A44', shoe: '#2A2420' } };
export const TEACHER = { body: 'woman', top: 'sari', hair: 'bun', glasses: true, bindi: true, seed: 15,
  col: { skin: '#C08A60', hair: '#2A2226', top: '#4A5A8A', trim: '#D8D0B8', shoe: '#3A2A20' } };
export const SHOPKEEPER = { body: 'man', top: 'kurta', hair: 'turban', beard: 'moustache', seed: 16,
  col: { skin: '#B07850', hair: '#1A161A', top: '#ECE6D8', top2: '#E0D8C8', trim: '#C84A2A', shoe: '#4A3426' } };
export const STRANGER = { body: 'man', top: 'kurta', hair: 'short', beard: 'beard', seed: 17,
  col: { skin: '#9A8A80', hair: '#141016', top: '#3A3A44', top2: '#2A2A30', trim: '#2A2A30', shoe: '#141414' } };

export const ALL = { FARMER, MOTHER, WIFE, GIRL, BOY, DADI, DADA, DRIVER, CLEANER, STUDENT, STUDENT_G, WATCHMAN, NURSE, DOCTOR, TEACHER, SHOPKEEPER, STRANGER };
