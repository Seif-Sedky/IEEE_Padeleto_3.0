// PADELETO — edit only this file when adding photos or changing court capacity.
// Paths are relative to the repository root (not to this JS file).
// Use stable IDs from the Teams sheet, not team names or seed numbers.
export const TEAM_PHOTOS = {
  // T1: 'assets/teams/T1.webp',
  // T2: 'assets/teams/T2.jpg',
};

// Optional separate photo taken after the final. Leave blank to use the
// winning team's existing photo, or its pixel emblem if none is available.
export const CHAMPION_PHOTO = '';
// Example: 'assets/champions.webp'

// The three physical courts remain visible even if no matches are assigned yet.
// Additional positive court numbers assigned in the Matches sheet are also shown.
export const COURT_COUNT = 3;

export function courtNumbers(matches=[], count=COURT_COUNT) {
  const n=Number(count);
  const courts=new Set(Array.from({length:Number.isSafeInteger(n)&&n>0?n:3},(_,i)=>i+1));
  for(const m of matches){const c=Number(m.court);if(Number.isSafeInteger(c)&&c>0)courts.add(c);}
  return [...courts].sort((a,b)=>a-b);
}
export function completedFinal(matches=[]) {
  return matches.find(m=>m.roundName==='Final'&&m.status==='completed'&&m.winner&&(m.winner===m.a||m.winner===m.b))||null;
}
