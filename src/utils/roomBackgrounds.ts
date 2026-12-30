import fileIslandBg from '../assets/images/lcd_adventure_beach_bg_1797723216560.jpg';
import starlitIslandBg from '../assets/images/room_starlit_island_1798618672360.jpg';
import cyberMatrixBg from '../assets/images/room_cyber_matrix_1798618672512.jpg';
import primaryVillageBg from '../assets/images/room_primary_village_1798618673831.jpg';
import colosseumArenaBg from '../assets/images/room_colosseum_arena_1798618675002.jpg';
import ancientTempleBg from '../assets/images/trial_nature_arena_1798573790418.jpg';
import neonArcadeBg from '../assets/images/lcd_cyber_city_bg_1797706867965.jpg';
import celestialSkyBg from '../assets/images/trial_holy_arena_1798573791242.jpg';
import sovereignThroneBg from '../assets/images/room_sovereign_throne_1798618676978.jpg';
import infinityNexusBg from '../assets/images/trial_dark_arena_1798573790097.jpg';

export const ROOM_HD_BACKGROUNDS: Record<string, string> = {
  'file-island': fileIslandBg,
  'starlit-island': starlitIslandBg,
  'cyber-matrix': cyberMatrixBg,
  'primary-village': primaryVillageBg,
  'colosseum-arena': colosseumArenaBg,
  'ancient-temple': ancientTempleBg,
  'neon-arcade': neonArcadeBg,
  'celestial-sky': celestialSkyBg,
  'sovereign-throne': sovereignThroneBg,
  'infinity-nexus': infinityNexusBg,
};

export const ROOM_DAYTIME_THEMES = new Set<string>([
  'file-island',
  'primary-village',
  'ancient-temple',
  'celestial-sky',
]);

export function getRoomHdBackground(themeId?: string | null): string | undefined {
  if (!themeId) return ROOM_HD_BACKGROUNDS['file-island'];
  return ROOM_HD_BACKGROUNDS[themeId] || ROOM_HD_BACKGROUNDS['file-island'];
}
