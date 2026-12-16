// Eight eighth-note cells per bar. A dash holds the previous note, a dot rests.
const verse = [
  'E4 - G4 A4 - G4 D4 -', 'C4 - - . E4 G4 A4 -',
  'B4 - G4 - D4 - E4 G4', 'A4 - - - . G4 E4 -',
  'F4 - A4 C5 - A4 G4 -', 'E4 - - G4 D4 - C4 -',
  'D4 E4 F4 - A4 - F4 -', 'G4 - - - . D4 E4 -',
];
const bridge = [
  'A4 - C5 - B4 A4 G4 -', 'F4 - - - . E4 F4 G4',
  'A4 - - E4 G4 - E4 -', 'D4 - - - . G4 A4 B4',
  'C5 - - A4 G4 - F4 -', 'E4 - G4 - B4 - G4 -',
  'A4 - F4 E4 - D4 C4 -', 'D4 - - - . . G3 B3',
];
const melody = [...verse, ...bridge, ...verse.slice(0, 4),
  'F4 - A4 C5 - B4 A4 -', 'G4 - E4 - . D4 C4 -',
  'D4 E4 F4 - D4 - B3 -', 'C4 - - - - . G3 B3'];
const chords = [
  'C', 'F', 'G', 'Am', 'F', 'C', 'Dm', 'G',
  'Am', 'F', 'C', 'G', 'F', 'Em', 'Dm', 'G',
  'C', 'F', 'G', 'Am', 'F', 'C', 'G', 'C',
];
const roots: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const eighth = 30 / 84;
const rate = 22050;

// Render once, so a busy game frame or a delayed timer cannot throw off the loop.
export function compose(context: BaseAudioContext) {
  const buffer = context.createBuffer(1, Math.round(melody.length * 8 * eighth * rate), rate);
  const samples = buffer.getChannelData(0);
  function note(step: number, length: number, pitch: number, voice: 'lead' | 'bass' | 'chime' | 'hat') {
    const start = Math.round(step * eighth * rate);
    const size = Math.floor(length * eighth * rate);
    const speed = 440 * 2 ** ((pitch - 69) / 12) / rate;
    for (let i = 0; i < size; i++) {
      const phase = (i * speed) % 1;
      const triangle = 1 - 4 * Math.abs(phase - .5);
      const envelope = Math.min(1, i / 200, (size - i) / 1100);
      let wave: number;
      switch (voice) {
        case 'lead': wave = (phase < .5 ? .105 : -.105) * (1 - .34 * i / size); break;
        case 'bass': wave = triangle * .19; break;
        case 'chime': wave = triangle * .089 * (1 - i / size); break;
        case 'hat': wave = (Math.random() - .5) * .105 * (1 - i / size); break;
      }
      samples[start + i] += envelope * wave;
    }
  }

  melody.forEach((bar, index) => {
    const start = index * 8;
    const chord = chords[index];
    const root = 36 + roots[chord[0]];
    const third = chord.endsWith('m') ? 3 : 4;
    note(start, 3.6, root, 'bass');
    note(start + 4, 3.25, root + (index % 2 ? -5 : 7), 'bass');
    const middle = index >= 8 && index < 16;
    const arpeggio = middle ? [19, 12 + third, 24, 19] : [12 + third, 19, 24, 19];
    arpeggio.forEach((offset, i) => note(start + 1 + i * 2, .91, root + offset, 'chime'));
    for (const beat of [2, 6]) note(start + beat, .23, 0, 'hat');
    const cells = bar.split(' ');
    cells.forEach((cell, i) => {
      if (cell === '-' || cell === '.') return;
      let beats = 1;
      while (cells[i + beats] === '-') beats++;
      note(start + i, beats - .09, 12 * (Number(cell[1]) + 1) + roots[cell[0]], 'lead');
    });
  });
  return buffer;
}
