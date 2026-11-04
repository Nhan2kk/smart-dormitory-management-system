import { useId } from 'react'
import './error-illustration.css'

/**
 * Hình minh họa trang 404/403 vẽ bằng SVG. Mọi màu lấy từ biến theme (`--color-primary` của màu hệ
 * thống người dùng chọn, `--color-surface`…), pha bằng `color-mix`, nên đổi màu hệ thống hay chế độ
 * sáng/tối thì hình đổi theo ngay — không còn ảnh PNG màu cố định.
 */
export function ErrorIllustration({ code, label }: { code: 403 | 404; label: string }) {
  const id = useId().replace(/:/g, '')
  const digit = `${id}-digit`
  const glow = `${id}-glow`
  const visor = `${id}-visor`
  const right = code === 404 ? '4' : '3'

  return (
    <svg
      viewBox="0 0 640 420"
      role="img"
      aria-label={label}
      className="error-illustration max-h-[52vh] w-full max-w-2xl"
    >
      <defs>
        <radialGradient id={glow} cx="50%" cy="52%" r="55%">
          <stop offset="0" style={{ stopColor: 'var(--ill-glow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ill-glow)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={digit} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ill-digit-top)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ill-primary)' }} />
        </linearGradient>
        <linearGradient id={visor} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ill-visor-top)' }} />
          <stop offset="1" style={{ stopColor: 'var(--ill-visor)' }} />
        </linearGradient>
      </defs>

      <ellipse cx="320" cy="215" rx="310" ry="200" fill={`url(#${glow})`} />

      {/* Trang trí phía sau: mây (404) hoặc cửa sổ trình duyệt bị chặn (403). */}
      {code === 404 ? (
        <g className="ill-drift">
          <Cloud x={118} y={92} />
          <Cloud x={522} y={86} />
        </g>
      ) : (
        <g>
          <rect
            x="196"
            y="58"
            width="248"
            height="128"
            rx="16"
            fill="var(--ill-soft)"
            stroke="var(--ill-line)"
            strokeWidth="3"
          />
          <line x1="196" y1="90" x2="444" y2="90" stroke="var(--ill-line)" strokeWidth="3" />
          <circle cx="220" cy="74" r="6" fill="var(--ill-primary)" />
          <circle cx="240" cy="74" r="6" fill="var(--ill-light)" />
          <circle cx="260" cy="74" r="6" fill="var(--ill-edge)" />
          <rect x="214" y="104" width="62" height="12" rx="6" fill="var(--ill-light)" />
        </g>
      )}

      {/* Hai chữ số lớn, mập: viền dày bo tròn CÙNG màu ruột chữ để làm đậm nét (viền trùng màu nên
          không lộ các đường bao chồng nhau của font variable), lớp chiều sâu phía sau cũng viền dày. */}
      <g
        className="ill-digits"
        fontFamily="inherit"
        fontWeight="900"
        fontSize="262"
        textAnchor="middle"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        <text
          x="138"
          y="336"
          fill="var(--ill-deep)"
          stroke="var(--ill-deep)"
          strokeWidth="22"
          transform="translate(8 11)"
        >
          4
        </text>
        <text x="138" y="336" fill={`url(#${digit})`} stroke={`url(#${digit})`} strokeWidth="22">
          4
        </text>
        <text
          x="502"
          y="336"
          fill="var(--ill-deep)"
          stroke="var(--ill-deep)"
          strokeWidth="22"
          transform="translate(8 11)"
        >
          {right}
        </text>
        <text x="502" y="336" fill={`url(#${digit})`} stroke={`url(#${digit})`} strokeWidth="22">
          {right}
        </text>
      </g>

      {/* Lá cây hai bên chân. */}
      <Leaves x={88} y={372} />
      <Leaves x={556} y={372} flip />

      {/* Khối lập phương lơ lửng. */}
      <g className="ill-drift-slow">
        <Cube x={70} y={250} size={13} />
        <Cube x={584} y={240} size={11} />
        <Cube x={118} y={392} size={9} />
        <Cube x={530} y={396} size={10} />
        <circle cx="96" cy="178" r="6" fill="var(--ill-light)" />
        <circle cx="560" cy="170" r="5" fill="var(--ill-primary)" />
      </g>

      {/* Bệ đá lơ lửng dưới chân robot. */}
      <ellipse cx="320" cy="404" rx="118" ry="8" fill="var(--ill-primary)" opacity="0.16" />
      <path d="M214 336 L426 336 L404 366 L362 392 L278 392 L236 366 Z" fill="var(--ill-rock)" />
      <path d="M206 326 L434 326 L426 340 L214 340 Z" fill="var(--ill-rock-top)" />
      <path
        d="M278 392 L300 366 L340 366 L362 392"
        fill="none"
        stroke="var(--ill-edge)"
        strokeWidth="2"
      />

      {/* Robot. */}
      <g className="ill-float">
        {code === 404 ? (
          <>
            {/* Ngồi gãi đầu. */}
            <Arm d="M276 252 L256 290" />
            <Arm d="M364 250 L394 206" />
            <circle
              cx="398"
              cy="198"
              r="15"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
            />
            <ellipse
              cx="294"
              cy="322"
              rx="26"
              ry="16"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
            />
            <ellipse
              cx="346"
              cy="322"
              rx="26"
              ry="16"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
            />
          </>
        ) : (
          <>
            {/* Đứng giơ tay "dừng lại". */}
            <ellipse
              cx="298"
              cy="324"
              rx="22"
              ry="14"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
            />
            <ellipse
              cx="342"
              cy="324"
              rx="22"
              ry="14"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
            />
            <Arm d="M276 250 L236 206" />
            <path
              d="M222 206 v-26 a6 6 0 0 1 12 0 v-6 a6 6 0 0 1 12 0 v4 a6 6 0 0 1 12 0 v30 c0 14 -10 22 -22 22 c-10 0 -14 -6 -14 -12 Z"
              fill="var(--ill-body)"
              stroke="var(--ill-edge)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </>
        )}
        <rect
          x="274"
          y="226"
          width="92"
          height="86"
          rx="36"
          fill="var(--ill-body)"
          stroke="var(--ill-edge)"
          strokeWidth="3"
        />
        <path d="M320 248 l15 8.5 v17 l-15 8.5 l-15 -8.5 v-17 Z" fill="var(--ill-primary)" />
        <path d="M313 270 v-7 l7 -5 l7 5 v7 h-4 v-5 h-6 v5 Z" fill="var(--ill-on-primary)" />

        <circle cx="248" cy="176" r="17" fill="var(--ill-primary)" />
        <circle cx="248" cy="176" r="8" fill="var(--ill-light)" />
        <circle cx="392" cy="176" r="17" fill="var(--ill-primary)" />
        <circle cx="392" cy="176" r="8" fill="var(--ill-light)" />
        <rect
          x="250"
          y="118"
          width="140"
          height="112"
          rx="52"
          fill="var(--ill-body)"
          stroke="var(--ill-edge)"
          strokeWidth="3"
        />
        <rect x="266" y="140" width="108" height="68" rx="31" fill={`url(#${visor})`} />
        <path
          d="M282 152 q14 -8 30 -6"
          stroke="var(--palette-white)"
          strokeOpacity="0.35"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M290 184 q10 -14 20 0 M330 184 q10 -14 20 0"
          stroke="var(--ill-eye)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />

        {code === 403 && (
          <g>
            <path
              d="M384 222 l44 15 v30 c0 28 -20 46 -44 56 c-24 -10 -44 -28 -44 -56 v-30 Z"
              fill="var(--ill-deep)"
              stroke="var(--ill-light)"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle
              cx="384"
              cy="270"
              r="18"
              fill="none"
              stroke="var(--ill-on-primary)"
              strokeWidth="6"
            />
            <line
              x1="371"
              y1="283"
              x2="397"
              y2="257"
              stroke="var(--ill-on-primary)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {/* Dấu hỏi (404) hoặc dấu chấm than (403). */}
      {code === 404 ? (
        <g className="ill-bob">
          <text
            x="362"
            y="104"
            fontFamily="inherit"
            fontWeight="900"
            fontSize="74"
            fill="var(--ill-primary)"
          >
            ?
          </text>
          <path
            d="M398 120 l10 -16 M412 132 l16 -8"
            stroke="var(--ill-light)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g className="ill-bob">
          <path
            d="M430 40 l-8 40 M452 62 l-24 26"
            stroke="var(--ill-primary)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <circle cx="414" cy="96" r="5" fill="var(--ill-light)" />
        </g>
      )}
    </svg>
  )
}

/** Cánh tay: viền mảnh phía dưới rồi lớp thân phủ lên. */
function Arm({ d }: { d: string }) {
  return (
    <>
      <path d={d} stroke="var(--ill-edge)" strokeWidth="28" strokeLinecap="round" />
      <path d={d} stroke="var(--ill-body)" strokeWidth="22" strokeLinecap="round" />
    </>
  )
}

function Cloud({ x, y }: { x: number; y: number }) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      fill="var(--ill-cloud)"
      stroke="var(--ill-edge)"
      strokeWidth="2"
    >
      <path d="M-62 22 a24 24 0 0 1 10 -44 a34 34 0 0 1 62 -8 a26 26 0 0 1 46 20 a22 22 0 0 1 4 32 Z" />
    </g>
  )
}

function Cube({ x, y, size }: { x: number; y: number; size: number }) {
  const s = size
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 ${-s} L${s} ${-s / 2} L0 0 L${-s} ${-s / 2} Z`} fill="var(--ill-cube-top)" />
      <path d={`M${-s} ${-s / 2} L0 0 L0 ${s} L${-s} ${s / 2} Z`} fill="var(--ill-cube-left)" />
      <path d={`M${s} ${-s / 2} L0 0 L0 ${s} L${s} ${s / 2} Z`} fill="var(--ill-cube-right)" />
    </g>
  )
}

function Leaves({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill="var(--ill-leaf)">
      <path d="M0 0 C-6 -30 6 -52 22 -60 C28 -40 20 -14 0 0 Z" />
      <path d="M4 0 C14 -22 34 -30 50 -28 C44 -12 26 -2 4 0 Z" opacity="0.8" />
      <path d="M-2 0 C-18 -14 -34 -16 -44 -10 C-34 0 -16 4 -2 0 Z" opacity="0.65" />
    </g>
  )
}
