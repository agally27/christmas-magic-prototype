import { FORMATS, type FormatId } from "@/config/formats";

/**
 * Personalised songs, written with ElevenLabs Music. Each scene has its own
 * four-part lyric, inspired by what happens on screen. For the 3D worlds the
 * parts are timed to the chapters, so the chorus lands as the camera reaches
 * the big moment and the recipient's name is sung as the greeting appears.
 * Cards have no fixed timeline, so they share one ~47-second shape.
 *
 * {N} is replaced with the recipient's name.
 */

export type SongStyle = "magical" | "jolly" | "cosy";

export const SONG_STYLES: Record<SongStyle, { label: string; hint: string; styles: string[] }> = {
  magical: {
    label: "Magical",
    hint: "Orchestra, music box and a warm voice",
    styles: ["christmas", "magical", "cinematic orchestral", "celesta", "music box", "warm female vocal", "sleigh bells"],
  },
  jolly: {
    label: "Jolly",
    hint: "Swinging big band and jingle bells",
    styles: ["christmas", "swing", "big band", "brass", "jingle bells", "upbeat", "warm male crooner vocal"],
  },
  cosy: {
    label: "Cosy",
    hint: "Acoustic guitar, piano and a gentle duet",
    styles: ["christmas", "acoustic", "acoustic guitar", "soft piano", "gentle male and female duet", "warm", "folk"],
  },
};

/** Seconds for intro, verse, chorus and outro. */
type Timing = [number, number, number, number];
interface SceneSong {
  timing: Timing;
  intro: string;
  verse: string;
  chorus: string;
  outro: string;
}

// Worlds: from the chapter spans in src/engine (opening, discovery, exploration, finale).
const WORLD_12 = [12, 12, 14, 10] satisfies Timing;
const CARD = [10, 13, 14, 10] satisfies Timing;

export const SONGBOOK: Record<FormatId, SceneSong> = {
  village: {
    timing: [13, 13, 16, 10],
    intro: "Somewhere beneath a winter sky,\nthe snow comes drifting down",
    verse: "A little village wakes in gold,\nlights on every window glow,\nthe market hums, the great tree shines,\nit's Christmas in the snow",
    chorus: "Skating on the frozen lake,\nlaughter ringing through the night,\n{N}, {N}, this is for you,\nMerry Christmas, shining bright",
    outro: "Lanterns rising, make a wish,\nMerry Christmas, {N}",
  },
  lanterns: {
    timing: WORLD_12,
    intro: "On the clearest night of all,\nthe northern lights begin to glow",
    verse: "Everybody gathers round,\na paper lantern in each hand,\nwhisper every wish you hold,\nand light it up across the land",
    chorus: "Let a thousand lanterns fly,\ndancing up to meet the stars,\n{N}, {N}, this one's for you,\nChristmas lights wherever you are",
    outro: "Every wish is floating high,\nMerry Christmas, {N}",
  },
  "snow-globe": {
    timing: [12, 12, 12, 10],
    intro: "By candlelight upon the shelf,\na tiny world is waiting",
    verse: "A little village under glass\nis dreaming of the snow,\ngive it a shake and watch it fall,\nso soft and sweet and slow",
    chorus: "Every shake a little magic,\nsnowflakes swirling all around,\n{N}, {N}, this is for you,\nChristmas in a snowy town",
    outro: "Hold this moment, keep it close,\nMerry Christmas, {N}",
  },
  "ice-palace": {
    timing: WORLD_12,
    intro: "At the end of a snowy avenue,\nwhere the silver fir trees grow",
    verse: "A palace made of ice and light\nis waking one by one,\nevery window catching fire\nlike the rising of the sun",
    chorus: "Up and up the lights are climbing,\nevery spire glittering bright,\n{N}, {N}, this is for you,\na palace shining in the night",
    outro: "Crystal bells and frosty stars,\nMerry Christmas, {N}",
  },
  forest: {
    timing: WORLD_12,
    intro: "As the sun sets on the forest\nand the snow lies soft and deep",
    verse: "Little trees light up the way,\nglowing softly, one by one,\nfollow where the fireflies go,\nChristmas magic has begun",
    chorus: "Fireflies dancing in the dark,\nleading to the great tree's glow,\n{N}, {N}, this is for you,\nMerry Christmas in the snow",
    outro: "Golden lights among the pines,\nMerry Christmas, {N}",
  },
  cabin: {
    timing: WORLD_12,
    intro: "Deep within the snowy woods,\nwhere the winter wind blows low",
    verse: "A little cabin, warm and bright,\nwith icicle lights aglow,\nsmoke is curling from the chimney,\nthere's a fire burning slow",
    chorus: "There's always a light on for you,\nand the door is open wide,\n{N}, {N}, come on home,\nit's warm and cosy inside",
    outro: "Cocoa by the fireside,\nMerry Christmas, {N}",
  },
  "ice-rink": {
    timing: WORLD_12,
    intro: "Snow is falling on the square,\nthe lights are strung up high",
    verse: "Skating on my own tonight,\nthen you came gliding by,\nI wobbled and you caught my hands,\nand we laughed beneath the sky",
    chorus: "Meet me on the ice,\nwhere the Christmas lights all shine,\n{N}, {N}, take my hand,\nI'm so glad that you are mine",
    outro: "Underneath the Christmas tree,\nMerry Christmas, {N}",
  },
  gift: {
    timing: WORLD_12,
    intro: "Waiting in the falling snow,\ntied up with a ribbon bow",
    verse: "Something wrapped with all our love\nis wiggling, can you see?\nThe ribbon starts to come undone,\nwhat could the present be?",
    chorus: "Open up and let it shine,\na fountain of gold so bright,\n{N}, {N}, this is for you,\nwrapped with love this Christmas night",
    outro: "The greatest gift is being loved,\nMerry Christmas, {N}",
  },
  "starlit-tree": {
    timing: [14, 14, 18, 46],
    intro: "Snow on the pine trees, stars in the air,\nthere's something magic waiting out there",
    verse: "One little light, then a hundred more,\nthe whole tree's glowing from the top to the floor,\nup we go, up we go, branch after branch,\nall the way up to the very top",
    chorus: "Fly, fly, up to the sky,\nwhere the shooting stars go flying by,\n{N}, {N}, light up the night,\nthe northern lights are shining bright",
    outro: "Wave to the moon as we sail on by,\nthe best of Christmas, up in the sky,\nso here's to you, the brightest star,\nMerry Christmas, {N}",
  },
  wreath: {
    timing: CARD,
    intro: "Ribbons red and ribbons gold,\na wreath upon the door",
    verse: "Holly berries, evergreen,\na bow tied up with care,\ncandles flicker in the hall,\nthere's Christmas in the air",
    chorus: "Hang the wreath and ring the bells,\ngather everyone you love,\n{N}, {N}, this is for you,\ngolden stars shine up above",
    outro: "Gilded wishes, all for you,\nMerry Christmas, {N}",
  },
  pine: {
    timing: CARD,
    intro: "Underneath the starry sky,\na lonely pine stands tall",
    verse: "Snow upon its branches lies,\na star upon the top,\ntwinkling in the winter night,\nwe wish it wouldn't stop",
    chorus: "Shine, shine, starlit pine,\nlight the way for everyone,\n{N}, {N}, this is for you,\nChristmas time has just begun",
    outro: "Starlight, star bright,\nMerry Christmas, {N}",
  },
  postcard: {
    timing: CARD,
    intro: "Greetings from a winter town,\nwhere the snow is falling down",
    verse: "Rooftops white and windows bright,\na postcard sent with love,\nsleigh bells jingle down the lane\nwith snowflakes from above",
    chorus: "Wish you were here this Christmas,\n{N}, {N}, this is for you,\nsending love across the miles,\nMerry Christmas, through and through",
    outro: "Signed and sealed with love,\nMerry Christmas, {N}",
  },
  robin: {
    timing: CARD,
    intro: "Little robin, red and round,\nhopping on the snowy ground",
    verse: "Holly leaves and berries bright,\nhe sings his winter song,\na tilted head, a fluffy chest,\nhe's whistling along",
    chorus: "Sing it, robin, sing it loud,\nspread the Christmas cheer,\n{N}, {N}, this is for you,\nthe merriest time of year",
    outro: "A little bird told me so,\nMerry Christmas, {N}",
  },
  candles: {
    timing: CARD,
    intro: "One by one the candles glow,\na soft and golden light",
    verse: "Flickering on the windowsill,\nthe night is calm and still,\nwarm and gentle, burning bright\nwith peace and with goodwill",
    chorus: "Candlelight, candlelight,\nglowing just for you,\n{N}, {N}, Merry Christmas,\nmay your every wish come true",
    outro: "Hold the light and make a wish,\nMerry Christmas, {N}",
  },
  reindeer: {
    timing: CARD,
    intro: "On Christmas Eve beneath the moon,\nthe sleigh is on its way",
    verse: "Reindeer leaping through the sky\nacross the silver light,\nsparkles trailing far behind,\nthey're flying through the night",
    chorus: "Up, up, over the rooftops,\ndashing through the starry blue,\n{N}, {N}, look up high,\nSanta's coming just for you",
    outro: "Sleepy village, snowy hills,\nMerry Christmas, {N}",
  },
  bauble: {
    timing: CARD,
    intro: "Hanging on the Christmas tree,\na bauble made of glass",
    verse: "Swinging gently, shining bright,\nreflecting every light,\ninside it there's a snowy world\nthat sparkles through the night",
    chorus: "Spin, spin, little bauble,\ncatch the twinkle and the glow,\n{N}, {N}, this is for you,\na little world of shining snow",
    outro: "Tied up with a ribbon bow,\nMerry Christmas, {N}",
  },
  aurora: {
    timing: CARD,
    intro: "Ribbons green across the sky,\nthe northern lights are here",
    verse: "Dancing over snowy peaks\nin violet and green,\na little cabin glowing red,\nthe brightest sky I've seen",
    chorus: "Northern lights are shining,\npainting colours just for you,\n{N}, {N}, Merry Christmas,\nunder skies of green and blue",
    outro: "Wrap up warm and watch the sky,\nMerry Christmas, {N}",
  },
  snowflakes: {
    timing: CARD,
    intro: "Paper snowflakes, cut by hand,\nare twirling in the air",
    verse: "No two the same, and just like you,\nthey spin and drift and play,\nfolded, cut and opened wide\nto make a winter's day",
    chorus: "Snowflakes, snowflakes, falling down,\nevery one is one of a kind,\n{N}, {N}, this is for you,\nthe loveliest you'll find",
    outro: "God Jul and Merry Christmas,\nMerry Christmas, {N}",
  },
  hedgehog: {
    timing: CARD,
    intro: "Through the snow at close of day,\na little hedgehog finds his way",
    verse: "Pushing a present, red and bright,\ntied with ribbon, wrapped up tight,\na rabbit peeps out from the snow\nto see where all the presents go",
    chorus: "Little lights on the little tree,\nshining out for you and me,\n{N}, {N}, this is for you,\nwrapped with love the whole year through",
    outro: "Friends together, snug and warm,\nMerry Christmas, {N}",
  },
  fox: {
    timing: CARD,
    intro: "Curled up underneath the birch,\na little fox is fast asleep",
    verse: "Down comes the very first snowflake,\nit lands upon her nose,\na sneeze, a blink, a look around,\nand off the little fox goes",
    chorus: "Jump into the snow, jump in the snow,\nthe first snow of the year,\n{N}, {N}, this is for you,\nwinter magic's here",
    outro: "A cap of snow upon her head,\nMerry Christmas, {N}",
  },
  mouse: {
    timing: CARD,
    intro: "Crackle goes the fire tonight,\nthe house is warm and still",
    verse: "Out pops a mouse in a little red hat,\nwith a sock no bigger than a thumb,\nshe hangs it up beside the fire,\nand waits for Christmas morning to come",
    chorus: "Sleep tight, little mouse, sleep tight,\nthere's magic in the air tonight,\n{N}, {N}, this is for you,\nmay all your Christmas dreams come true",
    outro: "A tiny gift, a tiny sock,\nMerry Christmas, {N}",
  },
  owls: {
    timing: CARD,
    intro: "High upon a snowy bough,\nbeneath the winter moon",
    verse: "One by one the owls fly in,\nthe branch dips down with snow,\nthe littlest owl comes tumbling last\nwith a songbook all aglow",
    chorus: "Hoo-hoo, sing the carol through,\nsinging out the whole night long,\n{N}, {N}, this is for you,\nan owl family's Christmas song",
    outro: "Under the moon we sing to you,\nMerry Christmas, {N}",
  },
  "robins-way": {
    timing: [12, 13, 14, 14],
    intro: "Morning in the snowy wood,\na little robin sings",
    verse: "Over the rooftops, over the snow,\npast every chimney, off she goes,\nshe finds a window, warm and bright,\nand follows the glow of the Christmas light",
    chorus: "Fly home, little robin, fly home,\nno one at Christmas should be alone,\n{N}, {N}, this is for you,\nmay every way lead home to you",
    outro: "Safe in the branches, the star shines bright,\nMerry Christmas, {N}",
  },
  "lost-mitten": {
    timing: [14, 24, 16, 14],
    intro: "Something red is in the snow,\na little puppy wants to know",
    verse: "Past the skaters on the pond,\npast the shops and on and on,\ntrotting through the village lane\nto bring the mitten home again",
    chorus: "Here it is, here it is, a mitten for you,\nlittle kindness, warm and true,\n{N}, {N}, this is for you,\nthe warmest wishes all year through",
    outro: "Curled up by the fire to sleep,\nMerry Christmas, {N}",
  },
  toyshop: {
    timing: [12, 14, 14, 12],
    intro: "The clock strikes twelve upon the street,\nthe toyshop window wakes",
    verse: "The soldier marches, the little train\nbrings baubles down the line,\nthe dolly dances, the teddy climbs\nto make the tree so fine",
    chorus: "Shine, little star, at the top of the tree,\nmagic for you and magic for me,\n{N}, {N}, this is for you,\nmay all your Christmas wishes come true",
    outro: "The toys are still, the tree aglow,\nMerry Christmas, {N}",
  },
  "sleigh-ride": {
    timing: [11, 12, 13, 14],
    intro: "Jingle bells across the farm,\nthe sleigh is on its way",
    verse: "Over the bridge and the frozen stream,\nthrough the woods where the moonbeams gleam,\nthe horse is trotting, the bells ring clear,\nGrandma and Grandpa's house is near",
    chorus: "Ride on, ride on through the snow,\nhome is where the hearth fires glow,\n{N}, {N}, this is for you,\nhome for Christmas, warm and true",
    outro: "The door swings wide, they wave hello,\nMerry Christmas, {N}",
  },
  "badger-star": {
    timing: CARD,
    intro: "Lanterns glowing in the wood,\nthe badgers trim their tree",
    verse: "Up goes the little one, high as can be,\nholding a star for the top of the tree,\nit floats from her paws on a sparkle of light\nand settles on top, shining bright",
    chorus: "Shine, little star, through the wood tonight,\nlanterns and love and a golden light,\n{N}, {N}, this is for you,\nmay all your Christmas wishes come true",
    outro: "Snug in the wood beneath the star,\nMerry Christmas, {N}",
  },
  "skating-pond": {
    timing: CARD,
    intro: "Golden sun on the frozen pond,\nthe skaters glide along",
    verse: "Twirling and turning across the ice,\nscarves in the wind and the air so nice,\nround and around as the sun goes down,\nwaltzing away by the little town",
    chorus: "Glide, glide, under winter skies,\nChristmas sparkling in your eyes,\n{N}, {N}, this is for you,\nwinter magic, all for you",
    outro: "The sun goes down, the lights come on,\nMerry Christmas, {N}",
  },
  starwatch: {
    timing: CARD,
    intro: "High upon a snowy hill,\na fox and hare sit still",
    verse: "The village twinkles far below,\nthe moon is silver on the snow,\nthen streaking through the starry sky\na shooting star goes sailing by",
    chorus: "Make a wish on a Christmas star,\nwherever you are, near or far,\n{N}, {N}, this is for you,\nmay every Christmas wish come true",
    outro: "Two friends together under the stars,\nMerry Christmas, {N}",
  },
  "tinsel-kittens": {
    timing: CARD,
    intro: "Crackle goes the fire tonight,\ntwo kittens come to play",
    verse: "One is tangled in tinsel gold,\none bats the bauble, brave and bold,\nit swings and spins and twinkles bright,\nby the cosy fire on Christmas night",
    chorus: "Purr, purr, cosy and warm,\nsafe inside from the winter storm,\n{N}, {N}, this is for you,\nlittle Christmas mischief too",
    outro: "Curled up warm by the fireside,\nMerry Christmas, {N}",
  },
  "carol-singers": {
    timing: [13, 14, 14, 13],
    intro: "Lanterns swinging down the lane,\nthe carol singers come again",
    verse: "Up in the attic, a face at the pane,\na little boy hears the old refrain,\non with his coat and his lantern bright,\nout through the door to the snowy night",
    chorus: "Come and sing, come and sing,\nlet the bells of Christmas ring,\n{N}, {N}, this is for you,\nMerry Christmas, warm and true",
    outro: "The tree is lit, the village sings,\nMerry Christmas, {N}",
  },
  "runaway-letter": {
    timing: [13, 14, 14, 13],
    intro: "A letter for Father Christmas,\nsealed with a dot of red",
    verse: "Whoosh goes the wind and away it flies,\nover the hedges and up to the skies,\na little fox cub sees it go\nand gallops after through the snow",
    chorus: "Off you go, little letter, fly,\npast the moon and across the sky,\n{N}, {N}, this is for you,\nmay all your Christmas wishes come true",
    outro: "Posted at last on a starry night,\nMerry Christmas, {N}",
  },
  lighthouse: {
    timing: [12, 14, 14, 14],
    intro: "Snow on the water, the day is done,\na little boat is still to come",
    verse: "Up in the tower the old keeper climbs,\nhangs up a wreath for Christmas time,\nhe lights the lamp and the great light turns,\nand out on the sea it burns",
    chorus: "Light the way home, light the way home,\nno one at Christmas should be alone,\n{N}, {N}, this is for you,\nhome for Christmas, warm and true",
    outro: "Safe in the harbour, the lanterns glow,\nMerry Christmas, {N}",
  },
  "gingerbread-mice": {
    timing: [11, 14, 15, 14],
    intro: "The baker's gone, the lights are low,\na little mouse comes through the snow",
    verse: "Out come the mice with a sweet and a swirl,\nicing the roof in a sugary curl,\ncandy canes and buttons bright,\na tiny candle, a window light",
    chorus: "Sweet dreams, sweet dreams on Christmas Eve,\na magical night to believe,\n{N}, {N}, this is for you,\nMerry Christmas the whole night through",
    outro: "Curled up snug, the mice asleep,\nMerry Christmas, {N}",
  },
  "mistletoe-mice": {
    timing: CARD,
    intro: "Candles glowing, the fire is low,\nup on the mantel two mice go",
    verse: "One from the left with a scarf of red,\none from the right with a bow on her head,\ntiptoe, tiptoe, slow and shy,\nmeeting where the berries lie",
    chorus: "Under the mistletoe, nose to nose,\nthat's how a Christmas love story goes,\n{N}, {N}, this is for you,\nall my love the whole year through",
    outro: "Under the mistletoe,\nMerry Christmas, {N}",
  },
  "stable-star": {
    timing: CARD,
    intro: "Quiet on the hillside,\nthe snow is falling deep",
    verse: "A little lamb and a donkey grey\nwait by the stable, warm in the hay,\nthey lift their eyes to the starry sky\nwhere the brightest star shines high",
    chorus: "Shine on, shine on, little stable star,\nshining for all of us near and far,\n{N}, {N}, this is for you,\npeace and love the whole year through",
    outro: "Shine on, little star,\nMerry Christmas, {N}",
  },
  "snow-squirrel": {
    timing: CARD,
    intro: "Morning in the garden,\nthe snow is soft and white",
    verse: "A little snowman standing there,\nno hat upon his snowy head,\nalong comes squirrel with an acorn cap,\nhop, hop, hop, and on it goes",
    chorus: "Hooray for the snowman, dapper and neat,\nhooray for the squirrel with the quick little feet,\n{N}, {N}, this is for you,\na little kindness, warm and true",
    outro: "A hat for the snowman,\nMerry Christmas, {N}",
  },
  "wren-wreath": {
    timing: CARD,
    intro: "Snow on the doorstep,\nthe evening's turning blue",
    verse: "Here comes a wren with a berry bright,\nflitting and fluttering in the light,\nshe finds the gap in the holly ring\nand tucks it in, then starts to sing",
    chorus: "Sing, little wren, at the Christmas door,\nthe wreath is complete, who could ask for more,\n{N}, {N}, this is for you,\nlove and laughter the whole year through",
    outro: "Sing, little wren,\nMerry Christmas, {N}",
  },
  "village-lights": {
    timing: CARD,
    intro: "Snow is falling on the green,\nthe village gathers round",
    verse: "Lanterns glowing, hand in hand,\nold and young together stand,\nthe lights come on across the snow,\nand every face is all aglow",
    chorus: "Here's to love, here's to hope,\nhere's to a bright New Year,\n{N}, {N}, this is for you,\nwith all of those you hold dear",
    outro: "Love and hope for the New Year,\nMerry Christmas, {N}",
  },
  "home-station": {
    timing: CARD,
    intro: "Steam is rising in the snow,\nthe train is pulling in",
    verse: "There's a lamp upon the platform\nand a little girl who waits,\nshe sees him through the snowflakes\nand she's running to the gates",
    chorus: "Coming home for Christmas,\nwhere the fire's burning bright,\n{N}, {N}, this is for you,\nhome with you tonight",
    outro: "Home for Christmas,\nMerry Christmas, {N}",
  },
  "pub-crawl": {
    timing: [12, 15, 14, 14],
    intro: "Yo! It's Christmas Eve, the snow's coming down,\nfour fine fellas out on the town",
    verse: "One is fat and one is thin,\none is tall with a whiskered chin,\nin through the door and out they come,\npub to pub, having fun",
    chorus: "Jingle jingle, pub to pub,\nraise a glass with the Christmas club,\nho ho ho and a hip hip hooray,\nwe rock the street on Christmas Day",
    outro: "Hold up, hold up, where's number four?\nWhere's {N}? Where's {N}?\nMerry Christmas, {N}!",
  },
  "frozen-lake": {
    timing: [12, 14, 16, 14],
    intro: "Snow on the water, the lake lies still,\nthe village is waiting beyond the hill",
    verse: "Grandma and I on the frozen shore,\na lantern to light us, as long before,\nthe first star rises above the spire,\nshining for all like a gentle fire",
    chorus: "Keep the faith, keep the light,\nhold it close this holy night,\n{N}, {N}, this is for you,\nlove and peace the whole year through",
    outro: "The star still shines on Christmas Eve,\nMerry Christmas, {N}",
  },
  "snow-friend": {
    timing: [14, 18, 16, 16],
    intro: "Roll the snow and pat it round,\na friend is waiting to be found",
    verse: "A carrot nose, a bobble hat,\na scarf of red and white,\nand when the moon came over the hill\nhe waved to me that night",
    chorus: "Fly with me tonight,\nover the rooftops, over the snow,\n{N}, {N}, this is for you,\nhold my hand and off we go",
    outro: "Morning comes, my friend is here,\nMerry Christmas, {N}",
  },
  "birthday-gift": {
    timing: WORLD_12,
    intro: "Something's waiting in the garden,\nwrapped in pink and tied with gold",
    verse: "Can you hear it wriggle, giggle,\nhop and jiggle, wiggle too,\nlittle ribbon, come undone now,\nthere's a secret here for you",
    chorus: "Pop goes the present, up goes the light,\nconfetti and colours, a birthday so bright,\n{N}, {N}, this is for you,\nhappy birthday, it's all for you",
    outro: "Every sparkle, every light,\nhappy birthday, {N}",
  },
  "wishing-cake": {
    timing: WORLD_12,
    intro: "Lights down low, hush, everyone,\nthe birthday cake is here",
    verse: "One little candle, two and three,\nfour and five for all to see,\nsix and seven, glowing bright,\nthe sweetest cake you've seen tonight",
    chorus: "Close your eyes and make a wish,\nblow the candles, one, two, three,\n{N}, {N}, confetti everywhere,\nhappy birthday, from me",
    outro: "Make a wish and hold it near,\nhappy birthday, {N}",
  },
  "birthday-cake": {
    timing: CARD,
    intro: "Hush now, tiptoe, here we go,\nseven candles in a row",
    verse: "Strawberries and cream on top,\nbunting strung from wall to wall,\none little light for every year,\nthe sweetest cake of all",
    chorus: "Happy birthday, make a wish,\n{N}, {N}, this is for you,\nevery candle burning bright,\nmay your every wish come true",
    outro: "Blow them out and make a wish,\nhappy birthday, {N}",
  },
  "birthday-balloons": {
    timing: CARD,
    intro: "Hold on tight, up we go,\nballoons are dancing high and low",
    verse: "Red and yellow, blue and green,\nthe finest bunch you've ever seen,\nover the meadow, over the hill,\nfloating higher, higher still",
    chorus: "Up, up and away,\n{N}, it's your birthday,\nfloating on a sunny breeze,\nhigher than the tallest trees",
    outro: "Up, up and away,\nhappy birthday, {N}",
  },
  "birthday-wish": {
    timing: CARD,
    intro: "Close your eyes and make a wish,\nunder the stars on a night like this",
    verse: "High up on the hill tonight,\none little candle, one little light,\nthe moon is listening, stars are too,\nwhatever you wish for, may it come true",
    chorus: "Make a wish upon a star,\n{N}, {N}, wherever you are,\nhappy birthday, shining bright,\nall your dreams come true tonight",
    outro: "Make a wish and hold it tight,\nhappy birthday, {N}",
  },
  "birthday-present": {
    timing: CARD,
    intro: "Wrapped in ribbon, tied with love,\na little something just because",
    verse: "Give it a shake, give it a spin,\nwhat could be hiding in?\nthe lid pops off, the streamers fly,\nconfetti tumbling from the sky",
    chorus: "Come to the party, come and stay,\n{N}, {N}, it's your day,\nthe best of friends, the sweetest day,\nhappy birthday, hip hooray",
    outro: "The sweetest day,\nhappy birthday, {N}",
  },
};

/** Keeps a name singable and safe to put in lyrics. */
export function singableName(name: string) {
  return name
    .replace(/[^\p{L}\p{M}' -]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
}

/** The ElevenLabs composition plan for a scene, style and name. */
export function compositionPlan(format: FormatId, style: SongStyle, name: string) {
  const song = SONGBOOK[format];
  const birthday = FORMATS[format].occasion === "birthday";
  // Birthday songs keep the style but lose the Christmas sounds.
  const base = SONG_STYLES[style].styles.map((s) =>
    !birthday ? s : s === "christmas" ? "birthday song" : s === "sleigh bells" ? "glockenspiel" : s === "jingle bells" ? "handclaps" : s,
  );
  const lyric = (s: string) => s.replace(/\{N\}/g, name);
  const avoid = ["dark", "sad", "aggressive", "rap", "heavy metal", "distorted", ...(birthday ? ["christmas", "sleigh bells"] : [])];
  const sections = [
    { tag: "Intro", text: lyric(song.intro), styles: [...base, "soft", "sparse", "gentle start"], avoid: [...avoid, "loud drums"] },
    { tag: "Verse", text: lyric(song.verse), styles: ["building", "warm", ...base.slice(0, 3)], avoid },
    { tag: "Chorus", text: lyric(song.chorus), styles: ["joyful", "full", "catchy", "uplifting", ...base.slice(0, 3)], avoid },
    { tag: "Outro", text: lyric(song.outro), styles: ["tender", "slowing down", "gentle resolution", "final soft chime"], avoid: [...avoid, "abrupt ending"] },
  ];
  return {
    chunks: sections.map((s, i) => ({
      text: `[${s.tag}]\n${s.text}`,
      duration_ms: song.timing[i] * 1000,
      positive_styles: s.styles,
      negative_styles: s.avoid,
      context_adherence: "high",
    })),
  };
}
