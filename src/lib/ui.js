// Tailwind class lists shared by the flower screens (MyFlower and FriendFlower): the pot on its stage, and the little
// things that fly off it. Kept here, whole, so Tailwind finds every class when it scans the source.

// the two columns: the pot on the left, the card on the right (one column on narrow screens)
export const GROW = 'mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-start gap-[clamp(24px,4vw,56px)] max-xl:grid-cols-1 xl:items-center';

// The stage: the pot, the watering can, and everything that flies off them, sized as one box so the can knows where
// the soil is. On wide screens it shrinks to leave --reserve px of the window for the rest (set on .world in App).
// (.stage: MyFlower looks the box up by it)
export const STAGE = 'stage @container relative mx-auto aspect-[200/260] w-[min(100%,440px,calc(52vh*200/260))] select-none xl:w-[min(100%,460px,calc((100dvh-var(--reserve))*200/260))]';

// the pot button, and the drawing in it (it sways while you point at it)
export const POT = 'group absolute inset-0 block touch-manipulation p-0 text-[#2f2a20] [-webkit-tap-highlight-color:transparent] focus-dash [--ring:6px] focus-visible:rounded-xl';
export const POT_ART = 'svg-fill block origin-[50%_96%] [&>svg]:origin-[50%_96%]';

// a number floating up off the pot: petals from a tap, water, an event's gift, or a tired tap
const FLOAT_BASE = 'pointer-events-none absolute z-5 animate-rise font-hand leading-[normal] font-bold motion-reduce:hidden';
export const FLOAT = {
  '': `${FLOAT_BASE} top-[30%] text-[34px] text-[#fffaf0] [text-shadow:0_1px_2px_rgba(40,25,5,.55),0_0_12px_rgba(255,214,120,.8)]`,
  dim: `${FLOAT_BASE} top-[30%] text-[24px] text-[#fffaf0] opacity-75 [text-shadow:0_1px_2px_rgba(40,25,5,.5)]`,
  blue: `${FLOAT_BASE} top-[52%] text-[30px] whitespace-nowrap text-[#eaf7ff] [text-shadow:0_1px_2px_rgba(10,40,70,.6),0_0_12px_rgba(120,200,255,.8)]`,
  gold: `${FLOAT_BASE} top-[20%] text-[26px] whitespace-nowrap text-[#fff3c8] [text-shadow:0_1px_2px_rgba(80,50,0,.6),0_0_14px_rgba(255,200,80,.9)]`
};

// a petal in the flower's colour (--petal), flung out by a tap
export const BIT = 'pointer-events-none absolute z-4 -mt-[9px] -ml-[7px] h-[18px] w-3.5 animate-burst rounded-[0_100%_0_100%] bg-[var(--petal)] bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,.55),transparent_55%)] shadow-[inset_-2px_-2px_3px_rgba(60,30,10,.25)] motion-reduce:hidden';

// a heart floating up when you send love
export const HEART = 'svg-fill pointer-events-none absolute top-[44%] z-3 -ml-[13px] size-[26px] animate-heart-up opacity-0 motion-reduce:hidden';

// a muted line of help
export const SUB = 'mt-1 text-base text-soft';

// an icon inside a button
export const BTN_ICO = 'svg-fill mr-1 inline-block size-[30px] align-[-7px]';
