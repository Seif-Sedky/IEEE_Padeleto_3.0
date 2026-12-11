// PADELETO — edit only this file when adding photos or changing court capacity.
// Paths are relative to the repository root (not to this JS file).
// Use stable IDs from the Teams sheet, not team names or seed numbers.
export const TEAM_PHOTOS = {
  T1: 'assets/teams/T1.jpeg',
  //T2: 'assets/teams/T2.jpeg',
  T3: 'assets/teams/T3.jpeg',
  //T4: 'assets/teams/T4.jpeg',
  //T5: 'assets/teams/T5.jpeg',
  T6: 'assets/teams/T6.jpeg',
  T7: 'assets/teams/T7.jpeg',
  T8: 'assets/teams/T8.jpeg',
  T9: 'assets/teams/T9.jpeg',
  T10: 'assets/teams/T10.jpeg',
  T11: 'assets/teams/T11.jpeg',
  T12: 'assets/teams/T12.jpeg',
  T13: 'assets/teams/T13.jpeg',
  //T14: 'assets/teams/T14.jpeg',
  T15: 'assets/teams/T15.jpeg',
  //T16: 'assets/teams/T16.jpeg',

};

// Optional separate photo taken after the final. Leave blank to use the
// winning team's existing photo, or its pixel emblem if none is available.
export const CHAMPION_PHOTO = 'assets/podium/gold.jpeg';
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
