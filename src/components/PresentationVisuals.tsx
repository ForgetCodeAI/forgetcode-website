import type { CSSProperties } from "react";

const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export function GridVisual() {
  return (
    <svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid meet" style={fill}>
      <line x1="40" y1="250" x2="860" y2="250" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
      <line x1="450" y1="40" x2="450" y2="460" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
      <line x1="450" y1="250" x2="566" y2="250" stroke="#83C167" strokeWidth="5" strokeLinecap="round" />
      <polygon points="566,240 590,250 566,260" fill="#83C167" />
      <line x1="450" y1="250" x2="450" y2="134" stroke="#FC6255" strokeWidth="5" strokeLinecap="round" />
      <polygon points="440,134 450,110 460,134" fill="#FC6255" />
      <text x="598" y="246" fill="#83C167" fontFamily="'JetBrains Mono', monospace" fontSize="24" fontWeight="700">i</text>
      <text x="466" y="116" fill="#FC6255" fontFamily="'JetBrains Mono', monospace" fontSize="24" fontWeight="700">j</text>
    </svg>
  );
}

export function VectorVisual() {
  return (
    <svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid meet" style={fill}>
      <line x1="40" y1="300" x2="860" y2="300" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
      <line x1="300" y1="60" x2="300" y2="470" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
      <line x1="585" y1="110" x2="585" y2="300" stroke="rgba(255,255,255,.32)" strokeWidth="2" strokeDasharray="6 7" />
      <line x1="585" y1="110" x2="300" y2="110" stroke="rgba(255,255,255,.32)" strokeWidth="2" strokeDasharray="6 7" />
      <line x1="300" y1="300" x2="585" y2="110" stroke="#FFD86E" strokeWidth="5" strokeLinecap="round" />
      <circle cx="585" cy="110" r="7" fill="#FFD86E" />
      <text x="600" y="104" fill="#FFD86E" fontFamily="'JetBrains Mono', monospace" fontSize="24" fontWeight="700">(3, 2)</text>
    </svg>
  );
}

export function SplitVisual() {
  return (
    <svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid meet" style={fill}>
      <line x1="90" y1="320" x2="380" y2="320" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      <line x1="235" y1="190" x2="235" y2="430" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      <line x1="235" y1="320" x2="305" y2="320" stroke="#83C167" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="235" y1="320" x2="235" y2="250" stroke="#FC6255" strokeWidth="4.5" strokeLinecap="round" />
      <text x="195" y="465" fill="#697082" fontFamily="'JetBrains Mono', monospace" fontSize="18">before</text>
      <text x="430" y="325" fill="#A7AEBD" fontFamily="'JetBrains Mono', monospace" fontSize="34">→</text>
      <line x1="520" y1="320" x2="810" y2="320" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      <line x1="665" y1="190" x2="665" y2="430" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      <g style={{ transformBox: "view-box", transformOrigin: "665px 320px", transform: "matrix(1,-0.28,0.46,1,0,0)" } as CSSProperties}>
        <line x1="665" y1="320" x2="735" y2="320" stroke="#83C167" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="665" y1="320" x2="665" y2="250" stroke="#FC6255" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <text x="630" y="465" fill="#697082" fontFamily="'JetBrains Mono', monospace" fontSize="18">after</text>
    </svg>
  );
}

export function ShearVisual() {
  return (
    <svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid meet" style={fill}>
      <line x1="40" y1="250" x2="860" y2="250" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
      <line x1="450" y1="30" x2="450" y2="470" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
      <g style={{ transformBox: "view-box", transformOrigin: "450px 250px", animation: "sx-shear 4s ease-in-out infinite alternate" } as CSSProperties}>
        <g stroke="rgba(199,125,255,.4)" strokeWidth="1.5">
          <line x1="330" y1="30" x2="330" y2="470" />
          <line x1="570" y1="30" x2="570" y2="470" />
          <line x1="40" y1="370" x2="860" y2="370" />
          <line x1="40" y1="130" x2="860" y2="130" />
        </g>
        <line x1="450" y1="250" x2="570" y2="250" stroke="#83C167" strokeWidth="6" strokeLinecap="round" />
        <polygon points="570,238 598,250 570,262" fill="#83C167" />
        <line x1="450" y1="250" x2="450" y2="130" stroke="#FC6255" strokeWidth="6" strokeLinecap="round" />
        <polygon points="438,130 450,102 462,130" fill="#FC6255" />
      </g>
    </svg>
  );
}
