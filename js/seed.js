export const TEAMS = [
 ['The Smash Club','Omar Hassan','Technical','Mariam Adel','Media'],
 ['Net Results','Youssef Ali','HR','Nour Ahmed','PR'],
 ['Court Jesters','Karim Mostafa','Logistics','Farah Samir','Technical'],
 ['Double Trouble','Adam Khaled','Media','Salma Tarek','HR'],
 ['Spin Doctors','Hassan Amr','PR','Laila Hany','Logistics'],
 ['The Underdogs','Malek Sherif','Technical','Jana Mahmoud','Media'],
 ['No Strings','Ziad Ashraf','Logistics','Hana Mohamed','PR'],
 ['Match Point','Ali Walid','HR','Yasmin Nabil','Technical']
].map((t,i)=>({id:`T${i+1}`,seed:i+1,name:t[0],player1:t[1],committee1:t[2],player2:t[3],committee2:t[4]}));
export const MATCHES = [
 {id:'Q1',court:1,start:'2026-12-11T10:00:00+02:00',status:'completed',scoreA:6,scoreB:3},
 {id:'Q2',court:2,start:'2026-12-11T10:00:00+02:00',status:'upcoming',scoreA:'',scoreB:''},
 {id:'Q3',court:1,start:'2026-12-11T11:00:00+02:00',status:'upcoming',scoreA:'',scoreB:''},
 {id:'Q4',court:2,start:'2026-12-11T11:00:00+02:00',status:'upcoming',scoreA:'',scoreB:''},
 {id:'S1',court:1,start:'',status:'upcoming',scoreA:'',scoreB:''},
 {id:'S2',court:2,start:'',status:'upcoming',scoreA:'',scoreB:''},
 {id:'F1',court:1,start:'',status:'upcoming',scoreA:'',scoreB:''}
];
