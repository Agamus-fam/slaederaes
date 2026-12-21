# SLÆDERÆS: contract between modules

> Opdateret 21-12-2026: Retningen er "Jeres egen familie og by". Nye dele: js/samvaer.js (blikke, vink, taleboble), js/kode.js (QR og fem tal), js/world-hjem.js (bålet hjemme), js/racers-family*.js (familiefigurer). Sandheden er koden; dele af teksten herunder er ældre.
3D family sled race (Danish, kids 4+, mostly iPhone Safari). Race down from the mountain, through a living town, first across the line wins.
Look: a hand-made toy town inside a snow globe. Rounded chunky low-poly shapes, saturated candy/Danish house colours (red, ochre, teal, pink), clean blue-shadowed snow, warm glowing windows, string lights, smoke, big readable silhouettes. Must look like a polished commercial kids' game, not programmer art. All player-visible text in natural Danish with æøå. Never emoji. No copyrighted characters or tunes.

Plain ES modules, no build step, no network, no external assets: models, textures (canvas) and sound are all procedural. `import * as THREE from 'three'` (import map in index.html -> vendor r186). Also `import {mergeGeometries} from './../vendor/BufferGeometryUtils.js'`.

## Coordinates
Everything is in track space (s,x,y); read js/track.js and js/defs.js first. Road is ground at y=0, |x|<=track.halfWidth(s) (about 7). track.toWorld / place / yaw / pitch. Objects face -Z (down the track), +X is right. 1 unit = 1 m. Race speed ~22 m/s, boost ~32. Jump apex ~1.6 m, ramp ~4 m, trampoline ~7 m. Course ~1700-2100 m (~80-90 s).
Camera ~6.5 m behind and 3.4 m above racer, fov ~70, portrait AND landscape, up to 4 split views (scene rendered once per view!).

## Performance budget (iPhone, 60 fps)
Whole frame < 140 draw calls and < 180k visible triangles per view. Merge static geometry by material with vertex colours, in ~80 m chunks (so frustum culling works), InstancedMesh for repeated things. Max 1 directional + 1 hemisphere light (world.js owns lights); no point lights, no shadow maps except as world.js decides on 'high' quality; use fake blob shadows and additive glow sprites. No allocation per frame. MeshLambertMaterial/MeshBasicMaterial/MeshToonMaterial preferred. quality = 'low'|'high'. Fog comes from scene.fog. All create* functions return dispose().

## Files and owners (edit ONLY your own files; other modules may be stubs while you work)
- defs.js, track.js, sim.js, main.js, camera: LEAD.
- courses.js (COURSE agent): `export const COURSES=[{id,name,tagline,theme:'by'|'havn'|'tivoli',segments,platforms,entities:(seed)=>Entity[],landmarks:[{type,s,side:-1|1|0,...}]}]`
  platform: {s0,s1,x0,x1,y,rampIn,solid,kind:'tag'|'bro'|'disk'}; solid => cannot pass below (front face crashes, sides block).
- entities.js (COURSE agent): `createEntities(scene, track, entities, theme, quality)` -> `{update(t,dt,focusList /*array of s*/), hit(id, kind) /*pickup taken or thing smashed: animate away, come back after 5 s for gave/kage, 8 s for smash*/, dispose()}`. Draws every OB type, animated, and all platforms INCLUDING their ramps. Also `createItemViews(scene, track)` -> `{sync(items, t, dt), dispose()}`, items: [{id,kind:'snebold'|'is'|'gaas',s,x,y}] live projectiles/puddles/geese.
- world.js (WORLD agent): `createWorld(scene, renderer, track, course, quality)` -> `{update(dt,t,cameras), dispose()}`. Sky, lights, fog, road surface + snowbanks, buildings, trees, tunnels/landmarks, start gate, finish square with giant Christmas tree and crowd, distant skyline, snowfall is fx.js. Also `createMenuStage(scene, renderer)` -> `{update(dt,t), slots:[Object3D x8] /*where racers stand*/, camera setup: camPos, camLook, dispose()}`: small gorgeous town-square diorama as menu background, works in portrait and landscape.
- racers.js (CHARACTER agent): `createRacerView({char,sled,color,name,quality,label=true})` -> `{group, update(dt, r), dispose()}`; group origin at sled's ground contact, facing -Z. r = {speed, steer:-1..1, y, vy, grounded, duck:bool, trick:0..1 (progress, 0 none), stun:0..1 (remaining), frozen:bool (turned to snowman), boost:bool, shield:bool, star:bool, goose:bool, happy:-1|0|1 (podium/menu mood), idle:bool}. main.js sets group.position and group yaw/pitch; the view animates inside. Also `racerIcon(charId,size)` -> canvas/dataURL 2D portrait for UI.
- fx.js (AUDIO+FX agent): `createFx(scene, quality)` -> `{update(dt, cameraFocusPositions:Vector3[]), trail(id, pos:Vector3, dir:Vector3, {speed,steer,grounded,boost,star}), burst(kind, pos:Vector3, color?) , dispose()}`, burst kinds: 'sne','crash','gave','kage','land','fryse','konfetti','boost','stjerner'. Falling snow around the cameras included. Plus `fx.setTheme(theme)`.
- audio.js (AUDIO+FX agent): `export const audio={unlock(),setMuted(b),muted,music(name|null) /*'menu','by','havn','tivoli','sejr'*/,intensity(0..1) /*last stretch: faster*/,sfx(name,{pan,vol,rate}),slide(level0..1,speed0..1,onIce),dispose()}`. sfx: 'klik','vaelg','hop','land','duk','crash','smash','gave','kage','kakao','snebold','fryse','skjold','is','nordlys','gaas','boost','rampe','trampolin','trick','taelle','start','maal','sejr','overhal'.
- ui.js, style.css, input.js, icons.js (UI agent): see below.
- net.js (NET agent): see below.

## UI
`createUI(root, handlers)` returns `ui`. ui owns all DOM. Menu flow designed so a 5-year-old who can't read can play: big pictures, one clear action per screen.
Screens: title (big logo, buttons: "Kør nu" quick race, "Sammen her" same device 2-4 players, "Hver sin skærm" online; sound toggle, help) -> player setup (character, sled, name, "Hjælp mig" helper toggle; for local: step through each player) -> course pick (3 cards + "Pokal" = all three) -> race HUD -> results.
Methods: `show(screen, data)`; screens 'title','setup','course','online','lobby','race','results','none'.
  setup data {players:[p], index, max}, p={name,char,sled,helper,color}. course data {courses,canCup}. online data {rooms:[{id,name,count,max,racing}],status:'connecting'|'ready'|'unavailable'|'offline'}. lobby data {players:[{id,name,char,sled,color,ready,me,host}],isHost,course,cup,bots}. results data {rows:[{name,char,color,time,place,me,points,total}],cup:{race,of}|null,final:bool,canContinue:bool,waiting:bool}.
handlers (LEAD implements): onQuick(), onLocal(n, faceToFace), onOnline(), onSetupDone(players), onCourse(idOrCup), onCreateRoom(), onJoinRoom(id), onLobbyStart(), onLobbyCourse(id), onLobbyBots(bool), onLobbyEdit(), onLeave(), onNext(), onAgain(), onMenu(), onPause(b), onMute(b), onPreview({char,sled}) /*selection changed, 3D menu shows it*/, onTitle().
HUD: `ui.hudInit(views:[{index,rect:{x,y,w,h} fractions,rotated:bool,color,name}], mode)`, then every frame cheap `ui.hud(i,{place,total,progress,others:[{p,color}],cookies,item:string|null,itemRolling:bool,speed,boost,wrongWay:false,time,finished,helper})`; `ui.countdown(n)` 3,2,1,0="KØR!"; `ui.message(i,text,kind)`; `ui.hint(i,'left'|'right'|'jump'|'duck'|null)` big translucent picture arrow used for helper players and first race.
input.js: `createInput(element)` -> `{setViews(views), read(i)->{steer:-1..1,jump:edge bool,duck:held bool,item:edge bool}, clear(), dispose()}`. Touch per view: drag sideways from where the finger lands = analog steering (~60px full, follows finger), flick up = jump, flick down = duck (held ~0.7 s or while held), tap on item button (ui draws it, data-item=i) = item. Rotated views invert. Keyboard: P1 arrows + Space/Shift... (P1 arrows: up jump, down duck, Enter/RightShift item; P2 WASD + Q/E; P3 IJKL + U; P4 numpad); when only one local player both arrows and WASD and Space(item) work. Gamepads map to players in order. Multi-touch must work for 4 at once.

## Net
`createNet()` -> `{status, init():Promise, onRooms(fn), create({name,player}):Promise<Room>, join(id,player):Promise<Room>, dispose()}`; Room -> `{id,isHost,me /*peer id*/, players() , onChange(fn), setPlayer(p), setLobby({course,cup,bots}) host only, lobby, start({seed,course,raceIndex,bots}) host only, onStart(fn({seed,course,raceIndex,players,bots,startAt /*local performance.now ms when race time=0*/})), sendState(r /*compact racer state*/, extra bots states if host), remote(id)-> latest interpolated {s,x,y,...} at a given race time, event(ev) reliable-ish broadcast, onEvent(fn(ev,from)), finish(time), leave()}`.
Transport 1: claude.ai artifact `room` capability, PRESENCE ONLY (view-only guests may not emit). Transport 2: BroadcastChannel for local testing when `?net=bc`.

## Testing
`node test/serve.mjs PORT` serves the folder. Playwright chromium is preinstalled globally: `require('playwright')` from a .cjs file works anywhere; launch args ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] for WebGL. Software rendering is slow: small viewports (390x844 @1x), few screenshots. Write your own test page test/<yourmodule>.html, look at your screenshots critically and iterate until it's beautiful. Use your own port.

## Runde 2: roligere, bredere, vejgafler (brugerens ønsker)
- The user found it too crowded and hectic, the road too narrow, steering hard, obstacles too close, camera too near.
- Base road half width is now 9-10.5 (was 6-9).
- Forks: `course.forks=[{s0,s1,half,left:{navn,stil},right:{navn,stil}}]`. track.js widens the road between s0 and s1 and puts an ISLAND in the middle, lateral extent -v..+v with v=track.island(s) (0 outside; tapers to a sharp nose over `taper`=34 m at both ends). Each route is as wide as the normal road. half 5-7, s1-s0 120-220 m, only where curvature is gentle (radius >= 90). track.halfWidth(s) already includes the widening. You cannot drive onto the island; the sim slides racers smoothly along its edge.
- stil: 'gade'|'is'|'skov'|'marked'|'tag'|'bolger'|'lys' (world.js dresses the two routes so they feel different).
- Difficulty level 0 rolig, 1 frisk, 2 vild: `course.entities(seed, level)`.

## Runde 3
- Vejens bredde følger antallet af slæder i løbet: `course.til(n)` i courses.js (n = alle i løbet, også computere og online). Alle i samme løb får samme n.
- Ingen usynlige kræfter på slæden: `node test/spor.mjs` skal ikke vise nogen linje uden "hjælper".
- `ovebakke` + `js/familie.js`: første tur (tiden venter på spilleren), genfærd af eget bedste løb (kun når man kører helt alene), familiens snemand (`js/snemand.js`).
- Kør `node test/udgiv.mjs` før hver udgivelse, så telefoner aldrig blander gamle og nye filer.
