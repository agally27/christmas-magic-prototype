import { PAINTED_CARDS, type PaintedCard, type PaintedCardId } from "@/films/films";
import { Scene } from "@/films/Scene";
import { CardBack, type FaceProps } from "./shared";
import { StoryTitle } from "./storybook/kit";
import { OCCASIONS } from "@/config/occasions";

/**
 * Painted cards: one hand-painted portrait scene in which the characters act
 * out a little story when the card comes out of its envelope, before
 * "Merry Christmas" and the name appear.
 */
function makeFront(id: PaintedCardId) {
  return frontFor(PAINTED_CARDS[id]);
}

export function frontFor(card: PaintedCard) {
  function PaintedFront({ config }: FaceProps) {
    return (
      <div className="card-face">
        {/* The card glides out of its envelope for about 1.8s first. */}
        <Scene shots={[card.shot]} aspect={2 / 3} delay={1.6} paper={false} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-[rgba(20,12,30,0.45)] to-transparent" style={{ zIndex: 60 }} />
        <div className="absolute inset-0" style={{ zIndex: 61 }}>
          <StoryTitle name={config.recipientName} at={card.titleAt} line={card.line} kicker={OCCASIONS[card.occasion ?? "christmas"].kicker} top="4%" glow="rgba(20,10,5,0.75)" />
        </div>
      </div>
    );
  }
  return PaintedFront;
}

function makeBack(id: PaintedCardId) {
  return backFor(PAINTED_CARDS[id]);
}

export function backFor(card: PaintedCard) {
  function PaintedBack({ config }: FaceProps) {
    return (
      <CardBack
        config={config}
        theme={{ paper: "linear-gradient(170deg, #fbf6ea 0%, #efe4cf 100%)", ink: "#4a2a1c", accent: "#a8303a", border: "#d8c4a2" }}
        motif={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.shot.bg} alt="" className="mx-auto aspect-square w-full rounded-full object-cover shadow-[0_0_0_3px_#fbf6ea,0_0_0_4px_#d8c4a2]" />
        }
      />
    );
  }
  return PaintedBack;
}

export const BadgerFront = makeFront("badger-star");
export const BadgerBack = makeBack("badger-star");
export const SkatingFront = makeFront("skating-pond");
export const SkatingBack = makeBack("skating-pond");
export const StarwatchFront = makeFront("starwatch");
export const StarwatchBack = makeBack("starwatch");
export const KittensFront = makeFront("tinsel-kittens");
export const KittensBack = makeBack("tinsel-kittens");
export const MistletoeFront = makeFront("mistletoe-mice");
export const MistletoeBack = makeBack("mistletoe-mice");
export const StableFront = makeFront("stable-star");
export const StableBack = makeBack("stable-star");
export const SquirrelFront = makeFront("snow-squirrel");
export const SquirrelBack = makeBack("snow-squirrel");
export const WrenFront = makeFront("wren-wreath");
export const WrenBack = makeBack("wren-wreath");
export const VillageLightsFront = makeFront("village-lights");
export const VillageLightsBack = makeBack("village-lights");
export const HomeStationFront = makeFront("home-station");
export const HomeStationBack = makeBack("home-station");
