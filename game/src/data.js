// Moonmere Ledger data: every named thing the lake can show you.
// depth: 0 surface .. 1 lake bed. phase: dawn/day/dusk/night activity 0..1.
export const SPECIES = [
 {id:'perch', name:'Dawn Perch', behaviour:'surface sipper', rarity:'common', depth:.18, min:.2, max:1.1, price:9, color:'#e8a13a', belly:'#f7d98b', fight:.35, phase:[1,.6,.7,.2]},
 {id:'minnow', name:'Glass Minnow', behaviour:'school darter', rarity:'common', depth:.3, min:.05, max:.3, price:4, color:'#bcd8e8', belly:'#eef7fb', fight:.2, phase:[.8,1,.6,.3]},
 {id:'roach', name:'Copper Roach', behaviour:'reed grazer', rarity:'common', depth:.42, min:.3, max:1.4, price:11, color:'#c96f3f', belly:'#f2c49b', fight:.4, phase:[.7,1,.8,.3]},
 {id:'bream', name:'Ledger Bream', behaviour:'slow bottom cruiser', rarity:'common', depth:.78, min:.8, max:3.2, price:16, color:'#8a9a5b', belly:'#d8dfae', fight:.5, phase:[.5,.8,.9,.6]},
 {id:'pike', name:'Reed Pike', behaviour:'deep ambush', rarity:'uncommon', depth:.55, min:1.2, max:6.5, price:34, color:'#4e7d4a', belly:'#cfe3b8', fight:.85, phase:[.9,.7,1,.4]},
 {id:'trout', name:'Moon Trout', behaviour:'current rider', rarity:'uncommon', depth:.35, min:.6, max:3.8, price:38, color:'#7d6fb8', belly:'#e3dcff', fight:.8, phase:[1,.5,.9,.7]},
 {id:'carp', name:'Emperor Carp', behaviour:'mud rooter', rarity:'uncommon', depth:.88, min:2, max:9, price:42, color:'#b8862e', belly:'#f4dd9a', fight:.9, phase:[.4,.9,.8,.5]},
 {id:'eel', name:'Lantern Eel', behaviour:'night lantern hunter', rarity:'rare', depth:.7, min:.8, max:4.5, price:65, color:'#2e6f6a', belly:'#a8e6cf', fight:.95, phase:[.2,.2,.7,1]},
 {id:'catfish', name:'Old Bell Catfish', behaviour:'bell-tower lurker', rarity:'rare', depth:.92, min:3, max:14, price:80, color:'#5b5f7a', belly:'#c9cce0', fight:1.15, phase:[.3,.4,.9,1]},
 {id:'koi', name:'Paper Koi', behaviour:'petal follower', rarity:'rare', depth:.25, min:.5, max:2.6, price:72, color:'#f2f0e6', belly:'#ffffff', fight:.6, phase:[1,.8,.6,.2]},
 {id:'sturgeon', name:'Iron Sturgeon', behaviour:'armoured deep runner', rarity:'epic', depth:.85, min:5, max:22, price:150, color:'#6e7f8d', belly:'#d5dee6', fight:1.35, phase:[.5,.6,.8,.9]},
 {id:'salmon', name:'Ember Salmon', behaviour:'leaping sprinter', rarity:'epic', depth:.4, min:1.5, max:8, price:120, color:'#d95f43', belly:'#ffd9b0', fight:1.25, phase:[1,.6,1,.3]},
 {id:'moth', name:'Mothwing Ray', behaviour:'dusk glider', rarity:'epic', depth:.6, min:2, max:11, price:140, color:'#9a7bb8', belly:'#e8dcff', fight:1.1, phase:[.3,.3,1,.8]},
 {id:'queen', name:'Queen of Moonmere', behaviour:'legendary moon riser', rarity:'legendary', depth:.5, min:6, max:18, price:400, color:'#f4c542', belly:'#fff3c4', fight:1.6, phase:[.6,.2,.8,1]},
];
export const BAITS = [
 {id:'worm', name:'Worm', cost:2, attract:1, depth:.55, note:'honest all-rounder'},
 {id:'corn', name:'Sweetcorn', cost:3, attract:1.1, depth:.7, note:'carp & bream candy'},
 {id:'fly', name:'Mayfly', cost:4, attract:1.15, depth:.15, note:'surface sippers'},
 {id:'minnowbait', name:'Live Minnow', cost:7, attract:1.3, depth:.5, note:'pike cannot resist'},
 {id:'glow', name:'Glow Grub', cost:9, attract:1.35, depth:.8, note:'night & deep fish'},
 {id:'petal', name:'Moon Petal', cost:14, attract:1.5, depth:.35, note:'rare fish notice'},
];
export const RODS = [
 {name:'Hazel Twig', cost:0, power:.75, tension:1.15, note:'grandad swore by it'},
 {name:'Cane Rod', cost:60, power:.95, tension:1, note:'steadier hands'},
 {name:'Split-Bamboo', cost:150, power:1.15, tension:.9, note:'sings under load'},
 {name:'Carbon Ledger', cost:320, power:1.4, tension:.8, note:'counts every gram'},
 {name:'Moonmere Master', cost:650, power:1.7, tension:.68, note:'built for the Queen'},
];
export const QUESTS = [
 {id:'q1', text:'Catch 3 Dawn Perch', target:3, reward:25, kind:'species', arg:'perch'},
 {id:'q2', text:'Land a fish over 4 kg', target:1, reward:40, kind:'weight', arg:4},
 {id:'q3', text:'Catch 8 fish today', target:8, reward:35, kind:'total', arg:8},
 {id:'q4', text:'Catch a rare-or-better fish', target:1, reward:60, kind:'rare', arg:1},
 {id:'q5', text:'Earn 150c from the shop', target:150, reward:50, kind:'earn', arg:150},
 {id:'q6', text:'Catch 5 different species', target:5, reward:55, kind:'variety', arg:5},
 {id:'q7', text:'Land a fish over 9 kg', target:1, reward:120, kind:'weight', arg:9},
 {id:'q8', text:'Catch the Queen of Moonmere', target:1, reward:500, kind:'species', arg:'queen'},
];
export const PHASES = [
 {name:'DAWN', sky:['#2b3a67','#e8906f','#ffd9a0'], water:['#2e6f8e','#123c55'], sun:.16},
 {name:'DAY', sky:['#3f8fd2','#9fd3ef','#e8f7ff'], water:['#2f9db8','#14506e'], sun:.55},
 {name:'DUSK', sky:['#3a2b5e','#c95f6e','#ffb37a'], water:['#3a5f8e','#16283f'], sun:.84},
 {name:'NIGHT', sky:['#0a1230','#1c2a55','#3a4a7a'], water:['#16324e','#081826'], sun:.5},
];
export const RARITY_COLOR = {common:'#cfe3ee',uncommon:'#8fe3a8',rare:'#6fc3ff',epic:'#d99aff',legendary:'#ffd94a'};
