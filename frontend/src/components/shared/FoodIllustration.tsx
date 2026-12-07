import type { ReactNode } from "react";

type FoodIllustrationProps = {
  variant?: string;
  className?: string;
  exploded?: boolean;
};

export const explodableVariants = ["sandwich"];

const shadow = (cx = 320, cy = 356, rx = 190, ry = 28) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#2c1a0e" opacity=".09" />
);

function Paper({ rotate = -3 }: { rotate?: number }) {
  return (
    <g transform={`rotate(${rotate} 320 300)`}>
      <path
        d="M136 262 L492 226 L540 330 L174 372 Z"
        fill="#fffaf2"
        stroke="#f4dcc0"
        strokeWidth="3"
      />
      <path
        d="M164 282 L470 250 M178 306 L500 274 M190 330 L512 298"
        stroke="#f6cfa9"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".65"
      />
      <g fill="#ee8a3c" opacity=".6">
        <circle cx="206" cy="300" r="3" />
        <circle cx="250" cy="286" r="2" />
        <circle cx="432" cy="284" r="3" />
        <circle cx="462" cy="318" r="2" />
      </g>
    </g>
  );
}

function SesameSeeds() {
  const seeds = [
    [272, 236],
    [312, 222],
    [352, 230],
    [388, 244],
    [300, 252],
    [344, 252],
  ];

  return (
    <g fill="#fff5dc" opacity=".9">
      {seeds.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="7" ry="4" transform={`rotate(-22 ${x} ${y})`} />
      ))}
    </g>
  );
}

function CrispyMarks({ x = 0, y = 0 }: { x?: number; y?: number }) {
  const marks = [
    "M0 0 q12 10 0 20",
    "M18 4 q14 10 2 22",
    "M38 0 q12 12 0 24",
    "M58 6 q10 9 0 18",
    "M76 2 q13 12 1 24",
  ];

  return (
    <g
      transform={`translate(${x} ${y})`}
      fill="none"
      stroke="#b75c0d"
      strokeWidth="3"
      strokeLinecap="round"
      opacity=".42"
    >
      {marks.map((mark) => (
        <path key={mark} d={mark} />
      ))}
    </g>
  );
}

function ExplodeLayer({
  exploded,
  offset,
  label,
  labelY,
  children,
}: {
  exploded: boolean;
  offset: number;
  label?: string;
  labelY?: number;
  children: ReactNode;
}) {
  return (
    <g
      className="explode-layer"
      style={{ transform: exploded ? `translateY(${offset}px)` : undefined }}
    >
      {children}
      {label && labelY !== undefined ? (
        <g className="explode-label" style={{ opacity: exploded ? 1 : 0 }}>
          <path d={`M446 ${labelY} H466`} stroke="#8a4b16" strokeWidth="2" strokeDasharray="4 4" />
          <circle cx="446" cy={labelY} r="4" fill="#8a4b16" />
          <text x="472" y={labelY + 8} fontSize="24" fontWeight="700" fill="#3d2414">
            {label}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function Sandwich({ double = false, exploded = false }: { double?: boolean; exploded?: boolean }) {
  return (
    <>
      {shadow()}
      <g className="explode-label" style={{ opacity: exploded ? 0 : 1 }}>
        <Paper />
      </g>
      <ExplodeLayer exploded={exploded} offset={50} label="Bottom bun" labelY={344}>
        <path
          d="M200 322 Q320 360 440 322 L424 346 Q320 382 216 346 Z"
          fill="url(#bun-bottom)"
        />
      </ExplodeLayer>
      <ExplodeLayer exploded={exploded} offset={0} label="Fillet" labelY={284}>
        <path
          d="M203 272 Q220 232 260 240 Q280 222 316 238 Q344 222 372 240 Q404 230 424 260 Q442 278 430 294 Q386 316 320 316 Q252 316 207 296 Z"
          fill="url(#gold)"
          stroke="#c46b13"
          strokeWidth="2"
        />
        <CrispyMarks x={224} y={252} />
        <CrispyMarks x={314} y={266} />
      </ExplodeLayer>
      {double && (
        <path
          d="M196 250 Q214 210 254 220 Q276 200 312 218 Q344 200 374 220 Q408 210 430 244 Q444 264 430 280 Q386 302 320 302 Q250 302 202 280 Z"
          fill="url(#gold)"
          stroke="#c46b13"
          strokeWidth="2"
        />
      )}
      <ExplodeLayer exploded={exploded} offset={-100} label="Pickles" labelY={300}>
        <g fill="#57802e">
          <ellipse cx="266" cy="300" rx="26" ry="9" transform="rotate(-4 266 300)" />
          <ellipse cx="330" cy="304" rx="28" ry="9" transform="rotate(3 330 304)" />
          <ellipse cx="392" cy="298" rx="24" ry="8" transform="rotate(-3 392 298)" />
        </g>
      </ExplodeLayer>
      <ExplodeLayer exploded={exploded} offset={-150} label="Top bun" labelY={236}>
        <path
          d="M196 258 Q212 198 320 190 Q428 198 444 258 Q384 282 320 282 Q256 282 196 258 Z"
          fill="url(#bun-top)"
          stroke="#a85e27"
          strokeWidth="2"
        />
        <g fill="#fff2d2" opacity=".45">
          <ellipse cx="262" cy="226" rx="42" ry="12" />
          <ellipse cx="370" cy="220" rx="36" ry="10" />
        </g>
        <SesameSeeds />
      </ExplodeLayer>
    </>
  );
}

function Biscuit() {
  return (
    <>
      {shadow(320, 352, 170, 25)}
      <Paper rotate={2} />
      <path
        d="M208 306 Q198 264 238 240 Q272 218 320 222 Q370 216 402 240 Q442 266 428 306 Q394 332 320 334 Q246 332 208 306 Z"
        fill="url(#bun-top)"
        stroke="#b46b2c"
        strokeWidth="2"
      />
      <path
        d="M232 280 Q250 254 290 262 M306 254 Q330 238 356 256 M374 274 Q394 254 414 272"
        fill="none"
        stroke="#9b5621"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".5"
      />
      <path
        d="M246 260 Q290 238 336 250 Q374 258 400 242"
        fill="none"
        stroke="#ffe3a8"
        strokeWidth="7"
        strokeLinecap="round"
        opacity=".65"
      />
      <g fill="#c47a2c" opacity=".5">
        <circle cx="252" cy="300" r="3" />
        <circle cx="318" cy="312" r="2.5" />
        <circle cx="392" cy="294" r="3" />
      </g>
    </>
  );
}

function ChickenPieces() {
  const pieces = [
    { x: 178, y: 240, r: -12, s: 1 },
    { x: 300, y: 226, r: 8, s: 1.1 },
    { x: 398, y: 258, r: -6, s: 0.92 },
  ];

  return (
    <>
      {shadow()}
      <Paper />
      {pieces.map((piece) => (
        <g key={`${piece.x}-${piece.y}`} transform={`translate(${piece.x} ${piece.y}) rotate(${piece.r}) scale(${piece.s})`}>
          <path
            d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z"
            fill="url(#gold)"
            stroke="#c46b13"
            strokeWidth="2"
          />
          <path d="M18 20 Q34 6 56 12 M28 46 Q46 32 70 40" fill="none" stroke="#b75c0d" strokeWidth="3" strokeLinecap="round" opacity=".4" />
          <ellipse cx="34" cy="18" rx="20" ry="8" fill="#ffe19a" opacity=".45" />
        </g>
      ))}
    </>
  );
}

function Tenders() {
  return (
    <>
      {shadow()}
      <Paper rotate={-1} />
      {[
        { x: 176, y: 250, r: -18 },
        { x: 278, y: 232, r: -4 },
        { x: 374, y: 252, r: 12 },
      ].map((tender) => (
        <g key={tender.x} transform={`translate(${tender.x} ${tender.y}) rotate(${tender.r})`}>
          <path
            d="M0 22 Q0 0 28 -8 Q58 -16 76 0 Q92 16 82 40 Q72 66 40 72 Q8 76 0 50 Z"
            fill="url(#gold)"
            stroke="#c46b13"
            strokeWidth="2"
          />
          <path d="M18 10 Q34 22 24 40 M40 4 Q58 18 48 42 M58 10 Q70 22 62 38" fill="none" stroke="#b75c0d" strokeWidth="3" strokeLinecap="round" opacity=".38" />
        </g>
      ))}
    </>
  );
}

function Wings() {
  return (
    <>
      {shadow()}
      <Paper rotate={2} />
      <g transform="translate(172 236) rotate(-20)">
        <path d="M6 24 Q2 0 26 -12 Q54 -24 78 -4 Q102 16 86 44 Q70 70 38 64 Q10 56 6 24 Z" fill="url(#gold)" stroke="#b85e0f" strokeWidth="2" />
        <path d="M24 8 Q44 20 34 42" fill="none" stroke="#a8530d" strokeWidth="3" strokeLinecap="round" opacity=".45" />
        <ellipse cx="56" cy="18" rx="22" ry="8" fill="#ffe19a" opacity=".4" />
      </g>
      <g transform="translate(326 256) rotate(8) scale(.94)">
        <path d="M4 18 Q6 -6 32 -14 Q64 -22 82 2 Q100 26 82 50 Q62 72 30 62 Q4 50 4 18 Z" fill="url(#gold)" stroke="#b85e0f" strokeWidth="2" />
        <path d="M22 4 Q42 16 32 38" fill="none" stroke="#a8530d" strokeWidth="3" strokeLinecap="round" opacity=".45" />
        <circle cx="62" cy="20" r="3" fill="#a8530d" opacity=".45" />
      </g>
    </>
  );
}

function Wrap() {
  return (
    <>
      {shadow()}
      <Paper rotate={-2} />
      {[
        { x: 162, y: 250, r: -16 },
        { x: 292, y: 240, r: 6 },
        { x: 412, y: 262, r: 20 },
      ].map((wrap) => (
        <g key={wrap.x} transform={`translate(${wrap.x} ${wrap.y}) rotate(${wrap.r})`}>
          <path d="M8 36 Q0 10 28 0 Q58 -10 78 8 L84 34 Q58 56 30 54 Q10 52 8 36 Z" fill="#f4dbaa" stroke="#d2aa68" strokeWidth="2" />
          <path d="M16 26 Q40 20 76 26" fill="none" stroke="#fff1cd" strokeWidth="7" strokeLinecap="round" />
          <g>
            <ellipse cx="36" cy="12" rx="14" ry="6" fill="#5d8b30" />
            <ellipse cx="56" cy="10" rx="14" ry="6" fill="#d84d2c" />
            <ellipse cx="47" cy="4" rx="12" ry="5" fill="url(#gold)" />
          </g>
        </g>
      ))}
    </>
  );
}

function Fries() {
  const sticks = Array.from({ length: 19 }, (_, index) => {
    const column = index % 7;
    const row = Math.floor(index / 7);
    return {
      x: 214 + column * 26 + (row % 2) * 10,
      y: 236 + row * 16 + (column % 2) * 6,
      r: -14 + ((index * 17) % 34),
    };
  });

  return (
    <>
      {shadow()}
      <Paper rotate={1} />
      <g>
        {sticks.map((stick) => (
          <rect
            key={`${stick.x}-${stick.y}`}
            x={stick.x}
            y={stick.y}
            width="16"
            height="92"
            rx="7"
            fill="url(#fries)"
            stroke="#cf7412"
            strokeWidth="1.4"
            transform={`rotate(${stick.r} ${stick.x + 8} ${stick.y + 46})`}
          />
        ))}
      </g>
      <path d="M208 302 Q240 288 278 298 Q320 282 362 300 Q398 288 430 306" fill="none" stroke="#fff4d6" strokeWidth="4" strokeLinecap="round" opacity=".65" />
    </>
  );
}

function Drink() {
  return (
    <>
      {shadow(320, 360, 120, 24)}
      <path d="M256 170 L384 170 L368 340 Q366 352 352 352 L288 352 Q274 352 272 340 Z" fill="url(#cup)" stroke="#e6e2dc" strokeWidth="2" />
      <path d="M264 216 L376 216 L362 340 Q360 344 354 344 L288 344 Q280 344 278 340 Z" fill="#c85a1f" opacity=".85" />
      <g fill="#fff3dc" opacity=".55">
        <rect x="283" y="230" width="26" height="24" rx="6" transform="rotate(-12 296 242)" />
        <rect x="324" y="248" width="24" height="22" rx="6" transform="rotate(14 336 259)" />
        <rect x="294" y="286" width="23" height="20" rx="5" transform="rotate(-8 305 296)" />
      </g>
      <path d="M260 184 Q320 170 380 184 L380 200 L260 200 Z" fill="#f2efe9" stroke="#d9d4cc" strokeWidth="2" />
      <rect x="334" y="112" width="10" height="86" rx="5" fill="#e8501f" transform="rotate(7 339 155)" />
      <path d="M298 250 Q320 236 342 250 Q354 264 340 280 Q320 292 300 280 Q286 264 298 250 Z" fill="#fffaf0" opacity=".85" />
    </>
  );
}

function Sauce() {
  return (
    <>
      {shadow(320, 348, 115, 20)}
      <path d="M244 250 L396 250 L382 336 Q380 346 368 346 L272 346 Q260 346 258 336 Z" fill="#f4f0e9" stroke="#d4cfc6" strokeWidth="2" />
      <ellipse cx="320" cy="250" rx="76" ry="22" fill="#fbf8f2" stroke="#d4cfc6" strokeWidth="2" />
      <ellipse cx="320" cy="250" rx="58" ry="14" fill="#c94a22" />
      <ellipse cx="304" cy="246" rx="18" ry="5" fill="#f08352" opacity=".7" />
      <path d="M244 270 Q320 284 396 270" fill="none" stroke="#e2ddd4" strokeWidth="3" />
    </>
  );
}

function Seafood() {
  return (
    <>
      {shadow()}
      <Paper rotate={-4} />
      {[
        { x: 200, y: 262, r: -12 },
        { x: 296, y: 238, r: 10 },
        { x: 386, y: 268, r: -6 },
      ].map((shrimp) => (
        <g key={shrimp.x} transform={`translate(${shrimp.x} ${shrimp.y}) rotate(${shrimp.r})`}>
          <path d="M8 46 Q-4 18 22 4 Q52 -12 76 8 Q98 28 82 52 Q66 74 40 64 Q22 58 8 46 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
          <path d="M22 42 Q16 24 32 14" fill="none" stroke="#b75c0d" strokeWidth="4" strokeLinecap="round" opacity=".4" />
          <path d="M66 12 Q76 4 86 10" fill="none" stroke="#b75c0d" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

function Meal() {
  return (
    <>
      {shadow(320, 368, 240, 28)}
      <Paper rotate={-2} />
      <g transform="translate(122 236) scale(.72)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
        <path d="M18 20 Q34 6 56 12 M28 46 Q46 32 70 40" fill="none" stroke="#b75c0d" strokeWidth="3" strokeLinecap="round" opacity=".4" />
      </g>
      <g transform="translate(238 214) scale(.84)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
        <path d="M18 20 Q34 6 56 12 M28 46 Q46 32 70 40" fill="none" stroke="#b75c0d" strokeWidth="3" strokeLinecap="round" opacity=".4" />
      </g>
      <g transform="translate(356 244) scale(.7)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
      </g>
      <g transform="translate(438 256) rotate(8)">
        {Array.from({ length: 8 }, (_, index) => (
          <rect
            key={index}
            x={index * 9}
            y={index % 2 ? 8 : 0}
            width="9"
            height="84"
            rx="4"
            fill="url(#fries)"
            transform={`rotate(${-12 + index * 3} ${index * 9 + 4} 42)`}
          />
        ))}
      </g>
      <g transform="translate(190 300) scale(.56)">
        <path d="M208 306 Q198 264 238 240 Q272 218 320 222 Q370 216 402 240 Q442 266 428 306 Q394 332 320 334 Q246 332 208 306 Z" fill="url(#bun-top)" stroke="#b46b2c" strokeWidth="3" />
      </g>
      <g transform="translate(430 160) scale(.5)">
        <path d="M256 170 L384 170 L368 340 Q366 352 352 352 L288 352 Q274 352 272 340 Z" fill="url(#cup)" stroke="#e6e2dc" strokeWidth="3" />
        <path d="M264 216 L376 216 L362 340 Q360 344 354 344 L288 344 Q280 344 278 340 Z" fill="#c85a1f" opacity=".85" />
      </g>
    </>
  );
}

function Pie() {
  return (
    <>
      {shadow(320, 352, 165, 22)}
      <Paper rotate={3} />
      <g transform="rotate(-6 320 280)">
        <path d="M190 282 Q224 222 320 218 Q416 222 450 282 Q436 338 320 342 Q204 338 190 282 Z" fill="url(#bun-top)" stroke="#a85e27" strokeWidth="2" />
        <path d="M212 278 Q246 240 320 238 Q394 240 428 278" fill="none" stroke="#ffe0a0" strokeWidth="7" strokeLinecap="round" opacity=".7" />
        <g fill="#f6e7c7" opacity=".9">
          <circle cx="250" cy="266" r="5" />
          <circle cx="298" cy="252" r="4" />
          <circle cx="354" cy="260" r="5" />
          <circle cx="396" cy="276" r="4" />
        </g>
      </g>
      <g fill="none" stroke="#fff6e8" strokeWidth="4" strokeLinecap="round" opacity=".8">
        <path d="M250 196 q10 -22 0 -44" />
        <path d="M320 188 q10 -24 0 -46" />
        <path d="M390 196 q10 -22 0 -44" />
      </g>
    </>
  );
}

function Foundation() {
  return (
    <>
      {shadow(320, 360, 160, 20)}
      <path d="M320 328 C262 288 214 254 214 208 C214 172 242 150 274 150 C294 150 310 160 320 176 C330 160 346 150 366 150 C398 150 426 172 426 208 C426 254 378 288 320 328 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
      <path d="M236 314 Q188 300 170 270" fill="none" stroke="#c46b13" strokeWidth="12" strokeLinecap="round" opacity=".35" />
      <path d="M404 314 Q452 300 470 270" fill="none" stroke="#c46b13" strokeWidth="12" strokeLinecap="round" opacity=".35" />
      <path d="M276 210 q20 -18 40 0" fill="none" stroke="#fff3d4" strokeWidth="6" strokeLinecap="round" opacity=".65" />
    </>
  );
}

function HeroSpread() {
  return (
    <g>
      {shadow(320, 392, 270, 30)}
      <Paper rotate={-2} />
      <g transform="translate(84 244) scale(.9)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
      </g>
      <g transform="translate(208 218) scale(1.05)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
      </g>
      <g transform="translate(350 236) scale(.95)">
        <path d="M0 48 Q-18 10 18 -10 Q40 -28 76 -8 Q112 10 104 46 Q96 78 54 82 Q12 86 0 48 Z" fill="url(#gold)" stroke="#c46b13" strokeWidth="2" />
      </g>
      <g transform="translate(468 262) rotate(10)">
        {Array.from({ length: 9 }, (_, index) => (
          <rect key={index} x={index * 10} y={index % 2 ? 10 : 0} width="10" height="100" rx="5" fill="url(#fries)" transform={`rotate(${-10 + index * 3} ${index * 10 + 5} 50)`} />
        ))}
      </g>
      <g transform="translate(150 300) scale(.6)">
        <path d="M208 306 Q198 264 238 240 Q272 218 320 222 Q370 216 402 240 Q442 266 428 306 Q394 332 320 334 Q246 332 208 306 Z" fill="url(#bun-top)" stroke="#b46b2c" strokeWidth="3" />
      </g>
      <g transform="translate(418 142) scale(.55)">
        <path d="M256 170 L384 170 L368 340 Q366 352 352 352 L288 352 Q274 352 272 340 Z" fill="url(#cup)" stroke="#e6e2dc" strokeWidth="3" />
        <path d="M264 216 L376 216 L362 340 Q360 344 354 344 L288 344 Q280 344 278 340 Z" fill="#c85a1f" opacity=".85" />
      </g>
    </g>
  );
}

function VariantArt({ variant, exploded }: { variant: string; exploded: boolean }) {
  switch (variant) {
    case "spicy-sandwich":
      return <Sandwich double />;
    case "sandwich":
      return <Sandwich exploded={exploded} />;
    case "biscuit":
    case "pie":
      return variant === "pie" ? <Pie /> : <Biscuit />;
    case "tenders":
      return <Tenders />;
    case "wings":
      return <Wings />;
    case "wrap":
      return <Wrap />;
    case "fries":
    case "sides":
      return <Fries />;
    case "drink":
      return <Drink />;
    case "sauce":
      return <Sauce />;
    case "seafood":
      return <Seafood />;
    case "meal":
    case "family":
    case "limited":
      return <Meal />;
    case "foundation":
      return <Foundation />;
    case "hero":
      return <HeroSpread />;
    case "chicken":
    default:
      return <ChickenPieces />;
  }
}

export function FoodIllustration({
  variant = "chicken",
  className = "",
  exploded = false,
}: FoodIllustrationProps) {
  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 640 460" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="presentation">
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd66b" />
            <stop offset="52%" stopColor="#f4a31f" />
            <stop offset="100%" stopColor="#d97a12" />
          </linearGradient>
          <linearGradient id="fries" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd873" />
            <stop offset="100%" stopColor="#e99a1c" />
          </linearGradient>
          <linearGradient id="bun-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#edb96c" />
            <stop offset="60%" stopColor="#d39245" />
            <stop offset="100%" stopColor="#b46b2e" />
          </linearGradient>
          <linearGradient id="bun-bottom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d99a52" />
            <stop offset="100%" stopColor="#b87434" />
          </linearGradient>
          <linearGradient id="cup" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e8e2d9" />
          </linearGradient>
        </defs>
        <VariantArt variant={variant} exploded={exploded} />
      </svg>
    </div>
  );
}
