import type { CSSProperties, ReactNode } from "react";

const GOLD = "oklch(0.82 0.13 88)";

/** Diagonal weave, so the black panel looks like cloth. */
const fabric: CSSProperties = {
  backgroundImage:
    "radial-gradient(circle at 50% 48%, oklch(0.66 0.13 82 / 0.22), transparent 62%), repeating-linear-gradient(45deg, rgb(255 255 255 / 0.045) 0 1px, transparent 1px 5px), repeating-linear-gradient(-45deg, rgb(255 255 255 / 0.025) 0 1px, transparent 1px 5px)",
};

/** Measuring tape marks: a short line every 10px and a long line every 50px. */
const tape = (direction: "to bottom" | "to right"): CSSProperties => {
  const [short, long] =
    direction === "to bottom" ? ["45% 100%", "75% 100%"] : ["100% 45%", "100% 75%"];
  return {
    backgroundImage: `repeating-linear-gradient(${direction}, #171717 0 1px, transparent 1px 10px), repeating-linear-gradient(${direction}, #171717 0 2px, transparent 2px 50px), var(--gradient-gold)`,
    backgroundSize: `${short}, ${long}, 100% 100%`,
    backgroundRepeat: "no-repeat",
  };
};

function ShirtPattern() {
  return (
    <svg
      viewBox="0 0 330 275"
      fill="none"
      className="mx-auto w-full max-w-[330px]"
      aria-hidden="true"
    >
      <style>{`
        @keyframes auth-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
        @keyframes auth-show { from { opacity: 0 } to { opacity: 1 } }
        .auth-draw { stroke-dasharray: 1; animation: auth-draw 1.8s ease-out both }
        .auth-show { animation: auth-show .8s ease-out 1.2s both }
      `}</style>

      {/* Shirt outline */}
      <g stroke={GOLD} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path
          className="auth-draw"
          pathLength={1}
          d="M130 32 L76 52 Q64 57 57 70 L20 132 L58 154 L90 108 V236 H240 V108 L272 154 L310 132 L273 70 Q266 57 254 52 L200 32"
        />
        <path className="auth-draw" pathLength={1} d="M130 32 Q165 14 200 32 L165 62 Z" />
        <path className="auth-draw" pathLength={1} d="M130 32 L138 76 L165 62 L192 76 L200 32" />
        <path
          className="auth-draw"
          pathLength={1}
          d="M158 66 V236 M172 66 V236"
          strokeWidth="1.2"
        />
        <path className="auth-draw" pathLength={1} d="M190 112 H224 V142 L207 152 L190 142 Z" />
      </g>

      {/* Stitch lines */}
      <g
        className="auth-show"
        stroke="white"
        strokeOpacity=".5"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      >
        <path d="M90 108 Q98 78 84 50 M240 108 Q232 78 246 50" />
        <path d="M27 124 L63 145 M303 124 L267 145" />
        <path d="M95 229 H153 M177 229 H235" />
        <path d="M194 118 H220" />
      </g>

      {/* Buttons and pocket embroidery */}
      <g className="auth-show">
        {[92, 122, 152, 182, 212].map((y) => (
          <circle key={y} cx="165" cy={y} r="3" fill={GOLD} />
        ))}
        <path
          d="M202 125 H212 M207 125 V141 M202 141 H212"
          stroke={GOLD}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Needle with its thread */}
      <g className="auth-show" strokeLinecap="round">
        <path
          d="M207 141 C232 172 296 176 288 214 S248 256 282 262"
          stroke={GOLD}
          strokeWidth="1.4"
        />
        <path d="M279 263 L322 238" stroke="white" strokeWidth="2.6" />
        <path d="M282 261 L288 257.5" stroke="#0a0a0a" strokeWidth="1" />
      </g>

      {/* Chest measurement */}
      <g className="auth-show" stroke="white" strokeOpacity=".45" strokeWidth="1">
        <path d="M90 254 H240 M90 249 V259 M240 249 V259 M96 251 L90 254 L96 257 M234 251 L240 254 L234 257" />
      </g>
    </svg>
  );
}

/** Shared look for the login page and the login popup. The logo file is public/incarnation-logo-light.png */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid md:min-h-[620px] md:grid-cols-[0.95fr_1fr]">
      <div className="relative bg-neutral-950 text-white" style={fabric}>
        {/* Measuring tape: bottom edge on phones, right edge on larger screens */}
        <div className="absolute inset-x-0 bottom-0 h-3 md:hidden" style={tape("to right")} />
        <div className="absolute inset-y-0 right-0 hidden w-5 md:block" style={tape("to bottom")} />

        <div className="p-1.5 pb-4.5 md:h-full md:p-4 md:pr-9">
          {/* Gold stitched edge */}
          <div className="flex h-full flex-col justify-between gap-5 rounded-xl border-2 border-dashed border-premium/60 px-5 py-5 md:px-6 md:py-7">
            <div>
              <img
                src="./src/assets/incarnation-logo-light.png"
                alt="Incarnation"
                className="w-44 md:mx-auto md:w-60"
              />
              <p className="mt-2 text-sm text-white/75 md:hidden">
                Uniforms for every team, from 1 piece to 10,000.
              </p>
            </div>
            <div className="hidden md:block">
              <ShirtPattern />
            </div>
            <div className="hidden text-center md:block">
              <p className="text-2xl font-black leading-tight">
                Every great team{" "}
                <span className="block" style={{ color: GOLD }}>
                  starts with a stitch.
                </span>
              </p>
              <p className="mt-2 text-sm text-white/70">
                Uniforms from 1 piece to 10,000, with your logo on them.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-center bg-background px-6 py-7 md:px-10 md:py-9">
        {children}
      </div>
    </div>
  );
}
