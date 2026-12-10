// Optional medal ceremony photographs, relative to the repository root.
// Placements are determined automatically from F1 and P3, not by team ID.
// Leave any path blank to show that medalist's normal team photo or pixel emblem.
export const PODIUM_PHOTOS = {
  gold: '',   // 'assets/podium/gold.webp'
  silver: '', // 'assets/podium/silver.webp'
  bronze: '', // 'assets/podium/bronze.webp'
};

export function podiumPhotoPath(place, photos = PODIUM_PHOTOS) {
  const medal = {1:'gold', 2:'silver', 3:'bronze'}[place];
  return medal && Object.hasOwn(photos, medal) ? String(photos[medal] || '').trim() : '';
}
