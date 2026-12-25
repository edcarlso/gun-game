/** What players are told after an update. Newest first; the build refuses a package.json version that has no entry here. Big things only, in plain words. */
export interface Release { v: string; title: string; items: [name: string, what: string][] }
export const RELEASES: Release[] = [
  { v: '2.23', title: 'TWICE AS MANY', items: [
    ['M29A10 Davy Junior', 'Two mini nukes a second instead of one. The drum still holds ten, so that is five seconds of work.'],
  ] },
  { v: '2.22', title: 'YOU CAN SEE IT COMING', items: [
    ['Tracer Rounds', 'Every round glows, all the way there. Red, or green from the AK. Three hits and wood is on fire. $1,800.'],
    ['Ammo', 'Has its own spot on every gun that fires bullets, so it goes with any magazine you like.'],
  ] },
  { v: '2.21', title: 'SIXTY A MINUTE', items: [
    ['M29A10 Davy Junior', 'An automatic mini nuke launcher. Ten in the drum, one a second, each with a mushroom cloud that comes up to your chest. $120,000.'],
    ['Akimbo', 'Two automatics take turns when you tap. The left one used to sit it out.'],
  ] },
  { v: '2.20', title: 'SHOW-OFF PAY', items: [
    ['Silly guns', 'Pay more. Up to double the cash for whatever they break: paint, parts, guns on guns and holding it wrong. The first of anything pays best.'],
    ['Gunsmith', 'Says what the gun is worth to the neighbours, and what it still lacks.'],
    ['Surprises', 'Twelve ideas pay a little extra. We are not telling you which.'],
  ] },
  { v: '2.19', title: 'NO SMOKING SIGN', items: [
    ['Wooden and paper signs', 'Burn. The flamethrower starts it, and so does a puddle, a tracer or something burning next door. Black from the bottom up, then down it comes.'],
    ['Metal and neon', 'Do not burn. Those you still have to argue with.'],
  ] },
  { v: '2.18', title: 'FEWER INTERRUPTIONS', items: [
    ['Players', 'Up to three of you now stand on the front page. Tap one, and it is their turn. A fourth and up are behind MORE.'],
    ['No more adverts', 'Nothing tells you what you can afford while you are busy. It is on the results, where the shopping is.'],
    ['Candy canes', 'Twice as tall, and some of them crossed. They snap into lengths of candy cane, which is what they are made of.'],
  ] },
  { v: '2.17', title: 'SIGNS OF TROUBLE', items: [
    ['Metal signs', 'They still play. Now they also bend, hang by one bolt and come down. Twenty to thirty rounds from the .22. A lot fewer from something rude.'],
    ['Grenades', 'Go off on a sign, instead of bouncing off it.'],
  ] },
  { v: '2.16', title: 'IF IT IS A THING, IT BREAKS', items: [
    ['Everything', 'The grill. The shed. Fences, counters, benches, lamps, the washing on the line. Hundreds of things that only stood there.'],
    ['What it is worth', 'Money and combo. Stars and percentages do not ask for any of it.'],
  ] },
  { v: '2.15', title: 'URBAN RENEWAL', items: [
    ['Downtown', 'The three buildings on the corners come down, with everything in them. It takes a lot. Or one nuke.'],
    ['The nuke', 'The cloud now stands on the ground, like it is supposed to.'],
  ] },
  { v: '2.14', title: 'WEEDING', items: [
    ['Later on', 'If you have got far enough to wonder why some of the scenery would not break: now it does.'],
  ] },
  { v: '2.13', title: 'SOMEBODY IS WINNING', items: [
    ['The players', 'Now in order, by money ever earned. Favourite gun, where they are, and how much they have ruined.'],
    ['First place', 'Comes with a hat.'],
  ] },
  { v: '2.12', title: 'SEASON\'S BEATINGS', items: [
    ['Holiday stuff', 'Trees, lots of balls, snowmen, wreaths and sleighs, in every place. All of it breaks. The trees burn.'],
    ['Presents', 'Do not shake them. Shoot them.'],
    ['Not feeling it?', 'Settings, Holiday stuff, off. It pays, but it never counts toward your stars.'],
  ] },
  { v: '2.11', title: 'WHO IS SHOOTING?', items: [
    ['Players', 'Up to eight on one browser, each with their own guns, money, medals and settings. Tap your name on the front page.'],
    ['Your progress', 'Exactly where you left it. You are the first player, and you have been given a name. Sorry. You can change it.'],
  ] },
  { v: '2.10', title: 'DO NOT STAND THERE', items: [
    ['Later on', 'If you have got far enough for something to shoot back: it has been thinking. It goes round. It waits for your reload.'],
    ['Standing still', 'No longer a plan. If something tells you to move, move.'],
  ] },
  { v: '2.9.1', title: 'THE NUKE COMES BACK', items: [
    ['The nuke', 'Reloads every time now, within about five seconds, whatever it is bolted to and whatever else you are shooting. So does everything else with one or two shots in it.'],
  ] },
  { v: '2.9', title: 'READ THE SIGNS', items: [
    ['Metal signs', 'Road signs, shop signs, billboards, warning notices. Shoot one the way you would shoot a steel target.'],
    ['Steel targets', 'Two more things to find out by shooting quickly.'],
  ] },
  { v: '2.8', title: 'MIND THE CIRCLE', items: [
    ['Shotguns', 'Wider, and with no holes in the pattern. Up close, if it is china and it is in the circle, it is gone.'],
    ['Last Chance Gas', 'One bullet no longer does the whole place. Each pile now wants a shot of its own. There are plenty.'],
    ['Fire rates', 'Every automatic now fires as fast as the real one. The Uzi slowed down and hits harder. The minigun sped up, as if it needed to.'],
    ['The gunsmith', 'On a computer every kind of part fits on the screen, so nothing hides past the edge.'],
  ] },
  { v: '2.7', title: 'LESS READING, MORE GUNS', items: [
    ['The front page', 'Fewer words, bigger buttons. Press PLAY and it plays.'],
    ['The bottom shelf', 'Knock a rack down and the china on the lowest board goes with it. It had it coming.'],
    ['Reloading', 'Magazines and slides sound like steel now, not cutlery. And nobody shouts the name of the move.'],
  ] },
  { v: '2.6', title: 'NOW HIT IT AGAIN', items: [
    ['Steel targets', 'Pick a small gun, pick a target, and do not stop. We are not saying anything else.'],
  ] },
  { v: '2.5', title: 'WE BOOKED YOU A HOLIDAY', items: [
    ['Mayan Ruins', 'The temple is old. The gift shop is not. Opens after the aquarium.'],
    ['The Great Wall', 'Miles of it, and one cable car. Opens after the balloon factory. Bring something with range.'],
    ['Last Chance Fair', 'Every ride goes. The big wheel goes furthest. Opens after the everything store.'],
    ['Already further than that?', 'They are open for you now. Nothing you had is gone.'],
  ] },
  { v: '2.4', title: 'IT THROWS FLAME NOW', items: [
    ['The flamethrower', 'Rebuilt. It throws a long stream of burning fuel that sticks to things and leaves burning puddles.'],
    ['Wet it down first', 'The second trigger sprays the fuel unlit. Cover the place, then add a spark. On a phone it is the WET button.'],
    ['Return your empties', 'Reload when the tank is nearly dry and the old one gets thrown. It goes off where it lands.'],
  ] },
  { v: '2.3', title: 'AIM COUNTS NOW', items: [
    ['Medals', 'Three in every place, each worth money once. "9mm only" is a real one.'],
    ['Aim bonus', 'Hit what you shoot at and the bill comes with a tip.'],
    ['Big guns are heavy', 'Enormous guns walk, aim and swap slower, and kick harder. Your problem now.'],
    ['Less time', 'Most places from the third one on give you 80 seconds, not 90.'],
    ['Amber', 'If something has an amber light on it, shoot the light. Spraying the rest of it takes a while.'],
  ] },
  { v: '2.2', title: 'THERE IS MORE', items: [
    ['Act Three', 'There is one now. Finish the second to find out. We are not saying anything else.'],
  ] },
  { v: '2.1.1', title: 'YOU CAN SEE IT NOW', items: [
    ['Less Smoke', 'Rockets that are not yours leave a lot less smoke behind, so you can see what fired them.'],
  ] },
  { v: '2.1', title: 'NOW WITH BENEFITS', items: [
    ['Old Glory', 'Put the flag on a gun and it fires red, white and blue. Flashes and tracers.'],
    ['Apple Pie', 'Now good for your health. One slice is plenty: a second pie is only for looks.'],
  ] },
  { v: '2.0.1', title: 'WE SAVED YOUR SPOT', items: [
    ['Checkpoint', 'The longest level now has one, right before its last fight. You will know it when you get there.'],
  ] },
  { v: '2.0', title: 'WE GOT YOU A CITY', items: [
    ['Downtown', 'A whole city crossing: taxis, buses, shop windows, hot dog carts and one giant donut. It opens after the oil refinery.'],
    ['Eagle, flag and apple pie', 'Three new things for your gun. The pie goes on the scope.'],
    ['Fewer tight spots', 'Places where you could get stuck for good, mostly at the army depot and the refinery, now let you go.'],
    ['Finish the job', 'Beat downtown. We are not saying why.'],
  ] },
  { v: '1.6', title: 'NOW WITH A BAND', items: [
    ['A song for every place', 'Slide guitar in the backyard, a very polite harpsichord in the china shop, a pipe organ in the museum, and eight more.'],
    ['It keeps up with you', 'The more you break, the harder the band plays.'],
    ['Too much?', 'Music has its own slider in Settings.'],
  ] },
  { v: '1.5.2', title: 'NOW WITH PAPERWORK', items: [
    ['This list', 'After an update, the game tells you what changed. You can read it again any time in Settings.'],
  ] },
  { v: '1.5.1', title: 'WE FIXED THE LIGHTS', items: [
    ['Balloon factory', 'No more black boxes and white fog on computers.'],
    ['High quality', 'Now actually looks better: cleaner edges, sharper shadows, no haze.'],
    ['Guns on guns', 'Mounted guns that run dry reload as soon as you let go of the trigger. Yes, including the nukes.'],
  ] },
  { v: '1.5', title: 'THE GUN SHOP IS OPEN', items: [
    ['Gun shop', 'Spend your money on the guns you want, one copy at a time. Guns you already earned are still yours.'],
    ['Four new places', 'Museum, aquarium, balloon factory and oil refinery. All of them breakable.'],
    ['Three stars', 'Wreck nearly everything and the next place opens right away.'],
    ['Mini nuke', 'Flies straight, like a rocket.'],
    ['More to break', 'The giant boot and tires at the gas station, and the stands in the piñata plaza.'],
  ] },
];
const num = (v: string) => { const [a = 0, b = 0, c = 0] = v.split('.').map(Number); return a * 1e6 + b * 1e3 + c; };
/** Releases after `from`, up to and including `to`. */
export const releasesBetween = (from: string, to: string) => RELEASES.filter((r) => num(r.v) > num(from) && num(r.v) <= num(to));
