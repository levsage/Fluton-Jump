/** Skins available in the Dressing Room. Prices are in fluton orbs. */
export const SKINS = Object.freeze([
  {
    id: 'classic',
    name: 'Classic Puff',
    blurb: 'The original sky-puff. Soft, bright, aerodynamic.',
    price: 0,
    swatches: ['#f6fdff', '#a8e6ff', '#59c8ff'],
  },
  {
    id: 'aurora',
    name: 'Aurora Bloom',
    blurb: 'Wears the northern lights like a scarf.',
    price: 80,
    swatches: ['#e9fff8', '#79f2c6', '#33d69a'],
  },
  {
    id: 'sunrise',
    name: 'Sunrise Scout',
    blurb: 'Bottled golden hour, ready for launch.',
    price: 140,
    swatches: ['#fff8e6', '#ffcf6b', '#ff9f1c'],
  },
  {
    id: 'ember',
    name: 'Ember Streak',
    blurb: 'Leaves a warm contrail behind every bounce.',
    price: 220,
    swatches: ['#fff3e2', '#ffb066', '#ff7a3d'],
  },
  {
    id: 'cosmic',
    name: 'Cosmic Nebula',
    blurb: 'Stardust core, violet halo, zero drag.',
    price: 320,
    swatches: ['#efe7ff', '#b79dff', '#7c5cff'],
  },
  {
    id: 'soot',
    name: 'Soot Shadow',
    blurb: 'The rare dark puff. Mites mistake you for family.',
    price: 480,
    swatches: ['#cfd6e8', '#6c7897', '#3b4460'],
  },
]);

export const skinById = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];
