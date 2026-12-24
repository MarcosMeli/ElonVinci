// Every icon, as one path in a 24 × 24 box
export const PATHS = {
  plus: 'M12 4V20M4 12H20', minus: 'M4 12H20', back: 'M15 4L7 12L15 20', on: 'M9 4L17 12L9 20', close: 'M5 5L19 19M19 5L5 19', open: 'M5 9L12 16L19 9',
  play: 'M8 5L18 12L8 19Z', pause: 'M8 5V19M16 5V19', again: 'M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5',
  screen: 'M3 9V3H9M21 9V3H15M3 15V21H9M21 15V21H15', screenOff: 'M9 3V9H3M15 3V9H21M9 21V15H3M15 21V15H21',
};
export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
