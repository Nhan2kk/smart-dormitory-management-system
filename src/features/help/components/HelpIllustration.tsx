import { useId } from 'react'

/** Decorative vector illustration, recoloured by the page's theme tokens. */
export function HelpIllustration() {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="help-illustration" viewBox="0 0 400 220" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="1">
          <stop className="help-stop-surface" />
          <stop offset="1" className="help-stop-tint" />
        </linearGradient>
        <linearGradient id={`${id}-accent`} x1="0" y1="0" x2="1" y2="1">
          <stop className="help-stop-highlight" />
          <stop offset="1" className="help-stop-accent" />
        </linearGradient>
      </defs>
      <ellipse cx="207" cy="192" rx="146" ry="8" className="help-art-shadow" />
      <g className="help-art-leaves">
        <path d="M83 186C37 177 25 145 24 123c38 7 59 30 59 63Z" />
        <path d="M86 184C53 147 45 107 51 84c36 22 47 61 35 100Z" />
        <path d="M329 187c34-43 38-75 30-104-32 21-44 56-30 104Z" />
        <path d="M333 188c27-5 49-27 53-49-27-1-47 20-53 49Z" />
      </g>
      <rect
        x="105"
        y="55"
        width="106"
        height="135"
        rx="13"
        className="help-art-block"
        transform="rotate(-9 158 122)"
      />
      <rect
        x="236"
        y="82"
        width="95"
        height="110"
        rx="13"
        className="help-art-block"
        transform="rotate(8 283 137)"
      />
      <rect
        x="122"
        y="26"
        width="111"
        height="162"
        rx="13"
        fill={`url(#${id}-paper)`}
        stroke="currentColor"
        strokeOpacity=".1"
      />
      <rect x="140" y="27" width="75" height="10" rx="4" className="help-art-line" />
      <g className="help-art-line">
        <rect x="140" y="57" width="48" height="8" rx="4" />
        <rect x="197" y="57" width="16" height="8" rx="4" />
        <rect x="140" y="78" width="73" height="7" rx="3.5" />
        <rect x="140" y="97" width="69" height="7" rx="3.5" />
        <rect x="140" y="116" width="76" height="7" rx="3.5" />
        <rect x="140" y="135" width="52" height="7" rx="3.5" />
        <rect x="195" y="155" width="19" height="17" rx="5" />
      </g>
      <text x="246" y="150" className="help-art-question-depth">
        ?
      </text>
      <text x="241" y="145" fill={`url(#${id}-accent)`} className="help-art-question">
        ?
      </text>
      <g stroke="currentColor" strokeWidth="5" strokeLinecap="round" opacity=".6">
        <path d="m73 44-10-9m27 3-5-12m-13 32-13-4m286-9 9-12m-1 28 14-6" />
      </g>
    </svg>
  )
}
