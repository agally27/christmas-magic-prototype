# Christmas Magic — Cinematic World Prototype

A real-time, cinematic Christmas village that plays like a short animated film and ends on a personalised greeting. It is the first prototype of a platform for personalised animated greetings: **reusable worlds and cards, any number of greetings**.

The home page is a small **studio**: write the greeting once (who it's for, who it's from, the message, a closing line and the music), then preview or send a link for any of ten formats:

| Format | Route | What it is |
| --- | --- | --- |
| Winter Village | `/village` | The original 3D film: snowfall, the tree, the market and skaters on the lake (52 s) |
| Lantern Night | `/lanterns` | The same valley on a clear night: aurora, and the villagers releasing ~200 paper sky lanterns (48 s) |
| Snow Globe | `/snow-globe` | A candlelit snow globe on a velvet table. Choose what's inside in the studio (or `?scene=`): a miniature of the village, a snowman, reindeer with a sleigh, a gingerbread house, or a decorated tree with a toy train (`village`, `snowman`, `reindeer`, `gingerbread`, `tree`). Shaken at key moments; tap to shake it yourself (46 s) |
| Ice Palace | `/ice-palace` | An avenue of snowy firs leads to a frosted palace; thousands of fairy lights climb its towers from the base to the spires (48 s) |
| Firefly Forest | `/forest` | A snowy path through towering firs at dusk: little trees light up as you pass, fireflies drift, and a great tree glows in a clearing (48 s) |
| Cosy Cabin | `/cabin` | A log cabin in the snowy woods with icicle lights, a lit fir and chimney smoke; the door opens on a firelit room for the greeting (48 s) |
| Meet on the Ice | `/ice-rink` | A town-square ice rink at night under strings of lights: two strangers nearly collide, she wobbles, he catches her hands, they twirl and skate hand in hand, and stop face to face beneath the great tree. Plays its own duet, "Meet Me on the Ice", by default (48 s) (hidden from the studio) |
| The Gift | `/gift` | A red present in the snow between pine boughs jiggles, unties its ribbon, and opens in a column of golden sparkles (48 s) |
| The Starlit Tree | `/starlit-tree` | A great Christmas tree alone in a snowy clearing at night. Its lights wake as you arrive, the camera climbs it branch by branch to the star, which bursts into light, then flies up into the night sky among the northern lights and shooting stars. As it swoops back down, every tree in the forest lights up, one after another, spreading out from the great tree. Plays its own swinging big-band song, "Top of the Tree" (92 s) |
| Gilded Wreath | `/cards/wreath` | Flat card: a gold wreath draws itself, berries glint, gold dust rises |
| Starlit Pine | `/cards/pine` | Flat card: a snowy fir with chasing lights, a pulsing star, shooting stars and snow |
| Winter Postcard | `/cards/postcard` | Flat card: red-ink village sketch on cream with smoking chimneys, a stamp and a postmark. The back is the writing side |
| Robin & Holly | `/cards/robin` | Flat card: a robin on a snowy branch hops, tilts its head and blinks while holly berries pop in |
| Candlelight | `/cards/candles` | Flat card: three church candles flicker on a pine garland with baubles; gold motes rise |
| Reindeer Moon | `/cards/reindeer` | Flat card: Santa's sleigh and team fly across a full moon above a snowy forest |
| Glass Bauble | `/cards/bauble` | Flat card: a red glass bauble swings on its ribbon as gold bands and snowflakes draw on |
| Northern Lights | `/cards/aurora` | Flat card: green and violet aurora ripple over mountains and a red cabin with a smoking chimney |
| Paper Snowflakes | `/cards/snowflakes` | Flat card: cut-paper snowflakes unfold, turn and drift on Scandinavian red |
| The Hedgehog's Gift | `/cards/hedgehog` | Storybook card: a hedgehog in a red scarf pushes a present through the snow to a rabbit; the tree lights up |
| The Fox's First Snow | `/cards/fox` | Storybook card: a sleeping fox is woken by the first snowflake, sneezes, and pounces into a snowdrift |
| The Mouse's Christmas Eve | `/cards/mouse` | Storybook card: a mouse hangs a tiny stocking by the fire, falls asleep, and finds a gift in it |
| The Owls' Carol | `/cards/owls` | Storybook card: a family of owls flies in to a moonlit branch and sings a carol together |
| The Robin's Way Home | `/films/robins-way` | Painted film: a robin flies from the dawn woods over the rooftops and in through a parlour window to the tree |
| The Lost Mitten | `/films/lost-mitten` | Painted film: a puppy finds a red mitten and carries it home through the village, then sleeps by the fire |
| Midnight at the Toyshop | `/films/toyshop` | Painted film: at midnight the toys in a shop window wake up and trim their tree; teddy puts the star on top |
| The Sleigh Ride | `/films/sleigh-ride` | Painted film: a family's horse-drawn sleigh crosses a bridge and moonlit woods to the grandparents' cottage |
| The Badgers' Star | `/cards/badger-star` | Painted card: a badger cub lifts a star to the top of the woodland tree |
| The Skating Pond | `/cards/skating-pond` | Painted card: skaters loop and twirl on a sunset pond by a cottage |
| Starwatch | `/cards/starwatch` | Painted card: a fox and a hare on a hilltop watch shooting stars over the village |
| Tinsel Kittens | `/cards/tinsel-kittens` | Painted card: two kittens by the fire, one tangled in tinsel, the other batting a bauble |
| The Carol Singers | `/films/carol-singers` | Painted film: carol singers cross a snowy village square, a boy watches from his window and runs out with his lantern to sing as the great tree lights up |
| The Runaway Letter | `/films/runaway-letter` | Painted film: the wind snatches a girl's letter to Father Christmas, and a fox cub chases it over the fields and posts it at nightfall |
| The Lighthouse Keeper's Christmas | `/films/lighthouse` | Painted film: an old keeper hangs a wreath and lights the great lamp, guiding a little fishing boat home to the harbour |
| The Gingerbread Mice | `/films/gingerbread-mice` | Painted film: mice slip into the closed bakery, decorate the gingerbread house and fall asleep beside it |
| Under the Mistletoe | `/cards/mistletoe-mice` | Painted card: two shy mice meet on the mantelpiece and touch noses under the mistletoe |
| The Stable Star | `/cards/stable-star` | Painted card: a lamb and a donkey by a lantern-lit stable under a shining star |
| A Hat for the Snowman | `/cards/snow-squirrel` | Painted card: a red squirrel gives a little snowman an acorn-cup hat |
| The Wren and the Wreath | `/cards/wren-wreath` | Painted card: a wren tucks a holly berry into the door wreath and the lantern lights up |
| Lights in the Snow | `/cards/village-lights` | Painted card: a village gathers round its tree on the green; a young family and an old couple arrive along the snowy lane as the lights come on, with a wish of love and hope for the New Year |
| Home for Christmas | `/cards/home-station` | Painted card: a steam train stands at a snowy country station; a traveller walks along the platform to his wife and little girl and they meet in a hug |
| The Star Over the Lake | `/films/frozen-lake` | Painted film about faith at Christmas: a grandmother and granddaughter walk a frozen lake at dusk on Christmas Eve, see the first star rise over the village spire, and join the villagers at church as the windows light up |
| The Snow Friend | `/films/snow-friend` | Painted film: a boy builds a snowman one winter afternoon; that night it comes alive, takes his hand and flies him over the snowy village under the moon, and at dawn he hugs his friend |
| The Christmas Pub Crawl | `/films/pub-crawl` | Painted film: four gentlemen in their finest (one stout, one thin, one tall, one short) go from pub to pub down an old cobbled street, merrier each time, until the last pub, where Dan has gone missing. Hidden from the studio; plays from its link only |

The storybook cards (`src/cards/storybook/kit.tsx`) play a short story when opened, in a hand-painted style: a brushed, still background layer, inked characters animated with CSS on a layer above, and watercolour paper over both.

The painted films and cards (`src/films/`) follow the style of traditional illustrated e-cards: soft gouache paintings with characters cut out on transparent layers, choreographed as plain data (`films.ts`) and played with the Web Animations API (`Scene.tsx`): camera pans and zooms, walks with a bob, pose changes, firelight, twinkling lights, sparkles and snow. Each has its own orchestral score; a film ends on a letter laid over the last painting.

Cards glide in, tilt toward the pointer and turn over on a tap to show the message. The first tap starts the music.

- Next.js 16 (App Router) · React 19 · TypeScript
- Three.js r187 via React Three Fiber 9, Drei 10 and `@react-three/postprocessing`
- Tailwind CSS 4 for the interface layer
- No 3D model, texture or audio files: every asset is generated at runtime (see [Assets](#assets))

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run typecheck
```

Requires Node 20+ and a WebGL2-capable browser.

### Useful URLs

| URL | What it does |
| --- | --- |
| `/` | The studio (greeting form + format menu). Old links with greeting params (`/?to=…`, `/?g=…`) redirect to `/village` |
| `/village` | The example greeting (for "Kelly") |
| `/village?greeting=the-okafors` | Loads `public/greetings/the-okafors.json` at runtime |
| `/lanterns?to=Sam&from=Alex&message=Merry%20Christmas!&music=silent-snowfall` | Override individual fields (works on every format) |
| `/cards/pine?g=<base64url JSON>` | A whole greeting packed into a shareable link (what the studio produces) |
| `/village?edit=1` | Opens the **Personalise** panel on a 3D world: edit text and music live, jump to the greeting, copy a share link |
| `/snow-globe?at=30` | Preview any moment of a 3D sequence (seconds). Music waits for a tap |
| `/village?quality=low` or `high` | Force a rendering tier |

## The Winter Village experience

| Time | Chapter | Camera | Caption |
| --- | --- | --- | --- |
| prelude | Invitation | Hovers in the night sky, moon and clouds | "A gift of Christmas magic for Kelly" + *Open your gift* (this click starts the audio) |
| 0–13 s | Opening | Tilts down from the moon and descends; the village lights switch on one by one | *Somewhere beneath a winter sky…* |
| 13–26 s | Discovery | Glides down the lantern path, through the market, up to the tree | *…a little village is lighting up for Christmas.* |
| 26–42 s | Exploration | Sweeps past the tree to the frozen lake, low along the ice among the skaters | *Laughter glides across the frozen lake,* |
| 42–52 s | Finale | Rises to the tree. The star brightens, the letterbox lifts and the greeting is revealed | The personalised greeting |
| 52 s+ | Epilogue | A slow, breathing arc around the tree. Drag to look around; *Replay* is offered | — |

On landscape screens the finale frames the tree right of centre, with the greeting on the left. On portrait screens the camera pulls back and lifts the tree, and the greeting sits beneath it. Pointer movement adds a subtle parallax throughout. *Skip* jumps to the greeting.

## Architecture

```
src/
  app/                  Next.js shell: layout (fonts), one static route per format, globals.css
  studio/               The home-page menu: greeting form, format tiles, share links
  config/               PERSONALISATION: pure data, no rendering
    greeting.ts           GreetingConfig type, defaults, validation (normaliseGreeting)
    loadGreeting.ts       Runtime resolution from URL / JSON / packed link
  engine/               THE REUSABLE WORLDS: know nothing about greetings or UI
    index.ts              Public API: the three worlds and their chapters, Timeline, quality tiers
    WorldCanvas.tsx       Shared <Canvas>: renderer, adaptive DPR, environment, camera director, post-processing
    World.tsx             Winter Village (ChristmasWorld)
    worlds/               VillageScene (shared valley), LanternWorld, SnowGlobeWorld
    timeline.ts           The engine's only input: a clock moving through each world's chapters
    layout.ts             Where everything is: terrain height, paths, cottages, stalls, lamps, lake
    palette.ts            The colour script for the whole scene
    quality.ts            High/low tiers + device detection
    camera/               Shot lists per world (Hermite-spline keyframes + epilogue orbit) + CameraDirector
    scene/                Sky, Lighting, Terrain, Snowfall, Atmosphere (mist, mountains), Glow
    props/                ChristmasTree, Village/cottage, Market, Lamps, FrozenLake, Skaters, PineForest, Bulbs, SkyLanterns
    materials/            Shared shaders: snow glitter, wind sway, window glow, twinkling bulbs
    utils/                Seeded random/noise, geometry builders, canvas textures
  audio/                MusicEngine (Web Audio), original scores, track registry, MusicPlayer UI
  experience/           Orchestration for 3D worlds: world registry (worlds.ts), Timeline + MusicEngine, overlays
  cards/                2D cards: CardExperience shell, SnowCanvas, the three designs (SVG + CSS animation)
public/greetings/       Example greetings loaded at runtime (stand-in for a future API)
public/previews/        Thumbnails of the 3D worlds for the studio menu (captured from the app)
```

### Separation of personalisation and rendering

`<ChristmasWorld timeline={timeline} />` (and likewise `LanternWorld`, `SnowGlobeWorld`) takes no greeting data at all. It renders the same world and runs the same camera sequence for every greeting. All personal content (names, message, subtitle, captions, music choice) lives in a `GreetingConfig`. Only the HTML overlay layer and the music engine read it. As a result:

- A greeting can change at runtime with no rebuild (try `?edit=1`, or edit a JSON file in `public/greetings/` and reload).
- In the SaaS platform, `loadGreeting` becomes an API call; `normaliseGreeting` already treats all input as untrusted (trimming, length limits, whitelisted music).
- The newer worlds share building blocks in `src/engine/worlds/kit.tsx`: `FairyLights` (thousands of bulbs in one draw call that switch on in sequence, e.g. from the base of a tower to its spire), `Motes` (fireflies and bokeh), `SnowGround`, and instanced `Firs`. `Sky` takes a `look` (colours, moon, stars, clouds) so each world has its own sky.
- New worlds implement the same `Timeline` contract and reuse the whole experience and audio layer. Adding one means: a scene inside `WorldCanvas`, a `ShotList`, chapter timings, and an entry in `src/experience/worlds.ts` (title, default captions, hint). Lantern Night and Snow Globe were built exactly this way; the snow globe even reuses the cottage and tree generators at 1:16 scale.
- Cards read the same `GreetingConfig`, so one studio link format works for every world and card.

### Timeline contract

`Timeline` is a tiny mutable clock, constructed with the world's chapter timings (every world uses the same four chapter names, so captions and the greeting reveal work everywhere). The engine advances it inside the render loop and reads `time` every frame, with no React re-renders. The UI subscribes to chapter changes, which happen about five times per playthrough, via `useSyncExternalStore`. `start()`, `seek(t)` and `skipToFinale()` are the only controls.

## Rendering techniques

- **Procedural modelling, merged by material.** Each cottage is modelled from parts: stone plinth, extruded gabled walls, timber framing, roof slabs, rounded snow blankets, icicles, chimney, framed windows with sills and shutters, a wreathed door and a porch lantern. Parts are painted with vertex colours and merged per material in `GeometryBucket`. The whole village of 17 cottages renders in about half a dozen draw calls; the market and lamps work the same way.
- **The Christmas tree** is 11 stacked "branch skirts": star-shaped, drooping cones with jagged tips, darker undersides and a dusting of snow. It carries well over a hundred metal ornaments, several hundred instanced twinkling bulbs on five spiralling strands, swagged gold bead garlands, an extruded star with a halo, wrapped presents and a garlanded fence.
- **Skaters** are articulated figures (hips, knees, shoulders, elbows, chest, head). They move with real skating mechanics: alternating outward-and-back pushes, bent knees, counter-swinging arms, lean into curves from speed × yaw rate, pelvis weight shift, and stretches of gliding between bursts. Styles include a couple holding hands, a parent with a child, a speed skater with hands behind the back, and a figure skater with open arms. Each joint's parts are baked into one mesh.
- **Frozen lake**: blurred planar reflection (`MeshReflectorMaterial`) with a procedural scratch-and-crack roughness map. The shore has rocks, reeds, a jetty and a bench.
- **Light** comes from moonlight with soft shadows, a hemisphere sky fill, three warm practical point lights and an environment map built from light-formers. Most of the visible light is emissive geometry: window shaders with curtains and per-window flicker, flickering lantern glass and twinkling bulbs. It is picked up by HDR bloom and reinforced by additive light pools on the snow and point-sprite halos (one draw call each).
- **Atmosphere**: three layers of snowfall (near bokeh, mid, far) in camera-following wrap volumes with per-flake size, speed, sway and depth fade. There is also exponential fog, drifting ground mist, chimney smoke, a shader sky (gradient, warm afterglow, twinkling stars, a detailed moon with halo, moonlit clouds) and a fogged mountain ring.
- **Life**: shader-driven wind sway on every fir; windows, lanterns and the tree switch on in sequence during the opening; glitter on the snow catches the light as the camera moves.
- **Post**: bloom (mipmap blur), ACES filmic tone mapping, vignette and fine film grain.

### Performance

- Two quality tiers (`src/engine/quality.ts`). Phones, small screens and devices with 4 or fewer cores get the low tier: fewer snowflakes and firs, a lower-resolution reflection, no MSAA, a smaller shadow map and fewer skaters. `PerformanceMonitor` also lowers the pixel ratio if the frame rate drops.
- Everything is deterministic (seeded) and built once at mount. Animation runs entirely in shaders or by mutating transforms, with no per-frame allocation.
- Measured in headless Chromium (software rendering): roughly 400–450 draw calls per frame at the high tier and roughly 370–390 at the low tier. These counts include the shadow pass, the ice reflection and post-processing. GPU frame rate has **not** yet been measured on real phones; that is the first thing to do on devices.

## Assets

**Painted set:** the paintings and character cut-outs in `public/painted/` were generated with the OpenAI image API, and the music with ElevenLabs Music. Each story has its own song (`public/audio/painted/songs/`, lyrics following what happens on screen) and its own instrumental score (`public/audio/painted/`). The stories, characters and lyrics are original.

What a painted story plays (`src/audio/soundtrack.ts`): the sender's own song if they made or uploaded one; otherwise the story's own song, which is the default ("Story's own song"), or its instrumental ("Story's own music"); or whichever built-in tune, or no music, the sender picked. Other formats treat the two story options as Starlight Waltz.

**Everything else is original and generated at runtime.** No third-party models, textures, HDRIs or recordings are used, so there are no licences to track. Textures (glow, mist, awning stripes, ice scratches) are drawn on canvases at startup. Fonts are Cormorant Garamond, Pinyon Script and Inter, all under the SIL Open Font License, served by `next/font`.

Procedural modelling was chosen over placeholder primitives: each important element is modelled with real detail. A production version would still benefit from authored assets. Recommended upgrades, in priority order:

| Asset | Why | Suggested sources (check each asset's licence before use) |
| --- | --- | --- |
| Rigged, animated skater characters (glTF) | Biggest jump in believability: faces, cloth, natural motion | Commission; or CC0 character packs (e.g. Quaternius) with custom skating animation |
| Hero Christmas tree and cottage set (glTF, baked AO) | Richer silhouettes and materials up close | Commission from a 3D artist; Sketchfab models filtered by CC-BY/CC0 |
| Snow, wood, stone, roof-tile PBR textures | Micro-detail on close-ups | Poly Haven / ambientCG (CC0) |
| Night-sky HDRI | Richer reflections on ornaments and ice | Poly Haven (CC0) |
| Original orchestral Christmas instrumental | The current score is a procedural placeholder | Commission (recommended), or a licence that explicitly allows embedding in a commercial SaaS |

How to drop them in:

- **Models**: replace the geometry builder in a prop (e.g. `props/cottage.ts`) with drei's `useGLTF`. The world layout and camera are unaffected, because positions come from `layout.ts`.
- **Music**: in `src/audio/tracks.ts`, change a track to `{ kind: "file", title, src: "/audio/your-track.mp3" }`. It streams through the same volume, fade and reverb chain.

## Audio

- Audio is created only inside the *Open your gift* click (or a tap on play), so browser autoplay rules are always respected.
- Six songs are performed live by a small Web Audio synth (`MusicEngine`, scores in `src/audio/scores.ts`): music-box melody from additive bell partials, a warm detuned pad through a slow filter, soft bass, occasional high twinkles, and a generated hall reverb.
  - *Starlight Waltz*: original, 3/4 in D major.
  - *Silent Snowfall*: original, a slow 4/4 lullaby in G.
  - *Jingle Bells*, *Deck the Halls*, *We Wish You a Merry Christmas*: public-domain carols in our own arrangements, with a "stride" accompaniment and shaken sleigh bells.
  - *Silent Night*: public-domain carol on a soft synthesised flute, in 6/8.
  - Repeats lift the melody an octave and add a counter-line.
- In the studio, tapping a song chooses it and plays a preview.
- The player is a small frosted pill: play/pause, a live equaliser, the track title and a volume slider. The volume slider opens on hover, or on tap on mobile.

## Voice messages and your own song

In the studio the sender can record a **voice message** (up to a minute) and upload **their own song** (MP3, M4A or WAV, up to 20 MB).

- The song replaces the built-in music. The voice message plays by itself when the greeting is revealed: at a world's finale, or when a card is turned to the message. The music dips under it, and a *Hear their message* button replays it.
- Recordings are made as WAV (`src/studio/recorder.ts`), which plays on every browser, including older iPhones that can't play Chrome's WebM recordings.
- Files go straight from the browser to **Vercel Blob**. `src/app/api/upload/route.ts` issues upload tokens and only allows audio, under `voice/` (8 MB) or `song/` (20 MB), with random file names.
- The link carries only the file addresses. `cleanAudioUrl` in `src/config/greeting.ts` accepts only Vercel Blob addresses, so a link can't play audio from elsewhere.

**Setup:** in the Vercel project, open *Storage → Create → Blob*, choose **public** access, and connect it to the project. Older stores add `BLOB_READ_WRITE_TOKEN`; newer ones add `BLOB_STORE_ID` and sign in with the deployment's own identity (OIDC), and uploads then use presigned URLs. Both work (`src/lib/storage.ts`). Redeploy. Until then, the studio says voice messages and songs are "coming soon".

Anyone with a link can play its audio. Uploaded files are kept until deleted in the Vercel dashboard.

### Read aloud by Lily

Instead of recording, the sender can tap **Have Lily read it**: an ElevenLabs voice (Lily, warm and British) reads "Dear Kelly… *message* *subtitle*. With love, from *sender*." The MP3 is stored in Vercel Blob under `narration/` and plays exactly like a recorded voice message. If the sender edits their words afterwards, the studio says so and offers *Read again*.

- `src/app/api/narrate/route.ts` calls ElevenLabs text to speech (`eleven_multilingual_v2`) and stores the result. The voice and the script are in `src/audio/narration.ts`.
- The server builds the script from the names and message, capped at the studio's field limits, so the route can't be used to read arbitrary long text.
- Each visitor can make 8 readings an hour. The count is kept in memory, so it is a speed bump rather than a wall: set a monthly credit limit on the ElevenLabs key as the real cap.

**Setup:** in ElevenLabs, create an API key with only the *Text to Speech* permission and a credit limit. In Vercel, add it as the environment variable `ELEVENLABS_API_KEY` and redeploy. The button appears only when both this key and the Blob store are set up.

For local testing without a Blob store, run the dev server with `NARRATION_DEV_LOCAL=1`: readings are saved under `public/dev-narration/` (ignored by git) instead.

### A song written for them

In the song box the sender can tap **Write a song**, pick the scene that inspires it and a style (*Magical*, *Jolly* or *Cosy*), and ElevenLabs Music writes and sings a song with the recipient's name in it. It plays instead of the built-in music, just like an uploaded song, titled "Kelly's Christmas Song".

- Each scene has its own lyric in `src/audio/songbook.ts`: an intro, verse, chorus and outro about what happens on screen (skaters on the lake, the palace lighting up to its spires, the robin singing).
- For the 3D worlds the four parts are timed to the four chapters, so the song is the length of the animation and the name is sung as the greeting appears. Cards have no fixed timeline and share a 47-second shape.
- `src/app/api/compose/route.ts` sends the composition plan (`music_v2_5`), and stores the MP3 in Vercel Blob under `song/`. A name is cleaned to letters, spaces, hyphens and apostrophes before it goes in the lyrics.
- Songs cost much more than readings: each visitor can write 3 an hour, and each server instance 60 an hour. Both counts are kept in memory, so put a credit limit on the key.

**Setup:** the same `ELEVENLABS_API_KEY`, which also needs the *Music* permission. Check that your ElevenLabs plan allows commercial use of generated music before selling songs.

## Occasions: Christmas and birthdays

The studio has a Christmas / Birthday switch at the top; `/birthday` opens it on birthdays. Switching changes the whole page: the background (snow or confetti), the colour theme (gold or rose, by redefining the `--color-gold-*` tokens under `[data-occasion]` in `globals.css`), the heading, the example message, the formats on offer, the music choices (no carols on birthdays) and the song writer's scenes.

Every format belongs to an occasion (`occasion` on `FORMATS`, card designs, painted cards and films; Christmas when unset). The players take their words from it, via `src/config/occasions.ts`: "Happy Birthday" instead of "Merry Christmas", "A birthday story for", the letter's heading, and the share text and link preview ("A birthday surprise for Kelly"). A birthday card opened without a greeting shows the birthday example, not the Christmas one.

Birthday cards so far are drawn in code (`src/cards/BirthdayCards.tsx`): **The Birthday Cake**, **Up, Up and Away**, **Make a Wish** and **The Present**, each with its own song and instrumental score in `public/audio/birthday`. "Create your own" also works for birthdays: the planner, house style and score prompts are switched to birthdays, and the custom scenes have coloured sparkles instead of snow.

There are two birthday 3D worlds, built on the engine behind The Gift (`src/engine/worlds/GiftWorld.tsx`, with a `party` theme: plum dusk sky, meadow instead of snow, balloons, rainbow confetti): **The Birthday Present** (`/birthday-gift`), a pink polka-dot present that unties itself and bursts into confetti, and **The Wishing Cake** (`/wishing-cake`), where seven candles light one by one and blow out for the wish. Each has its own song in `public/audio/worlds`. Worlds take `occasion` in `src/experience/worlds.ts`, which sets the intro ("A birthday surprise for") and the example message.

The Birthday Present follows its song (`starPlan` in `GiftWorld.tsx`): the player reads the song's length first, and the scene is planned to it. With the built-in song it runs 92 seconds: after the lid comes off its lights fly up out of the clearing and settle as stars (`Ascent`), and the camera looks up at them through an `interlude` chapter. If the greeting has a `memories` video (uploaded in the birthday studio under "Special memories", to the `memories/` Blob folder), it plays there in four floating bubbles, each a different quarter of the clip, under the words "Special memories" (`src/experience/Memories.tsx`); without one, a single line about the stars. The camera then comes back down for the message. With a long uploaded song (2.5 minutes or more) the stars section stretches: shooting stars, northern lights that fade in over the treetops, the memories under them, a shower of shooting stars on the song's second big moment, and the scene stays in the sky and fades behind the message as the song ends. Its song, **Light Up the Night**, is an original euphoric piano-house anthem with a male vocal, timed to those moments, and can also be picked as a tune for any greeting.

To add another occasion: add it to `OCCASIONS`, give its formats `occasion`, and add a background in the studio's `BACKGROUNDS` and a colour block in `globals.css`.

## Create your own

At the top of the studio, the sender describes a scene in their own words and picks a **painted card** or an **animated film**. `/api/create` then:

1. plans it with an OpenAI text model (`gpt-5.4-mini` by default): a title, one background (card) or two (film), an optional character and how they arrive (walk in, fly, or stand), and a brief for the music. The plan is told to keep everything original (no existing characters, brands or real people) and suitable for all ages;
2. paints the backgrounds and the character in parallel with the same house style as the hand-made painted cards (`gpt-image-2` by default). The character is painted on a transparent background where the model allows it, otherwise on flat magenta that is keyed out with `sharp`;
3. unless "Add my own music" is ticked, writes an instrumental score for the scene with ElevenLabs Music at the same time;
4. stores everything in Vercel Blob and returns the addresses.

The link carries those addresses (`custom` in the greeting config, validated like the audio links) and `/yours` builds the animation from them with `src/films/custom.ts`, playing through the same `Scene`, card and film players as the hand-made ones. With "Add my own music" ticked, the sender's uploaded or written song plays; otherwise the score. It takes one to three minutes; limits are 3 creations per visitor an hour and 40 per server instance (in memory).

**Setup:** add `OPENAI_API_KEY` in Vercel (with access to the image and text models) and redeploy; the Blob store and `ELEVENLABS_API_KEY` are already used. Optional: `OPENAI_IMAGE_MODEL` and `OPENAI_TEXT_MODEL` override the models. Until the key is set, the panel shows "coming soon".

## Sending a greeting

A greeting is sent as a **link**. The whole greeting travels inside the link (`?g=`), so no database or account is needed. Every send option in the studio uses that same link.

- **Send sheet** (`src/studio/SendSheet.tsx`). Opens from *Send ✦* on any format tile and offers:
  - *Share…*: the phone's own share sheet (`navigator.share`). It appears only on iPhone, Android and Safari.
  - WhatsApp (`wa.me`), Messages (`sms:`) and Email (`mailto:`), each with a ready-written message and the link.
  - Copy link, and Open preview.
  - A QR code (`qrcode`) you can download and print inside a paper card.
- **Link previews**:
  - Each format page sets personalised Open Graph and Twitter metadata in `src/app/share-metadata.ts`, for example "A Christmas gift for Kelly · From Andy and Theo Xxx".
  - `/api/og` (`src/app/api/og/route.tsx`) draws a 1200×630 preview image: a still of the format with the recipient's name in script.
  - The image is rendered with `next/og` and converted to a small JPEG with `sharp`, because WhatsApp ignores large preview images.
  - Format titles, preview stills and share text are in `src/config/formats.ts`.
- **Unwrapping**:
  - The flat cards arrive in a matching envelope (`src/cards/Envelope.tsx`). Tapping the wax seal opens it and starts the music.
  - The 3D worlds show "with love from …" on the opening gate.

Things to know:

- Messaging apps fetch link previews anonymously. Vercel **preview** deployments are behind Vercel Authentication by default, so they show no preview. Test with the production URL, or turn off Deployment Protection.
- WhatsApp and iMessage cache a link's preview the first time they fetch it.
- Links are long, and anyone with a link can read the message in it. Short links would need a small database.

## Deliberately out of scope (for now)

Authentication, payments, gift cards, databases and SaaS administration. Vercel Blob is used only to store voice messages and songs. Natural next steps:

1. Device testing on real phones and tuning of the low tier.
2. Commissioned soundtrack and hero character assets (see above).
3. A greeting API behind `loadGreeting`, which would also allow short links (`/g/abc123`) and private greetings.
4. More "themes" via `palette.ts` and alternative shot lists (dawn, aurora night).
