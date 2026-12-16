// 근거를 가리키는 살색 유리 손가락 (혜림 12/16). 참고 그림을 보고 SVG로 새로 그렸어요. 움직임은 screens.css 의 .gh
export default function GlassHand({ label }: { label: string }) {
  return (
    <svg className="gh" viewBox="0 0 64 84" role="img" aria-label={label}>
      <defs>
        <linearGradient id="gh-s" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stopColor="#FFF3E8" stopOpacity=".97" /><stop offset=".4" stopColor="#FFD3B0" stopOpacity=".94" /><stop offset="1" stopColor="#F0A56F" stopOpacity=".94" /></linearGradient>
        <linearGradient id="gh-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7A52E8" /><stop offset="1" stopColor="#431F94" /></linearGradient>
      </defs>
      <g fill="url(#gh-s)" stroke="#B8683A" strokeOpacity=".6" strokeWidth="1.5" strokeLinejoin="round">
        {/* 손바닥 · 편 손가락 · 접은 손가락 셋 · 엄지 */}
        <path d="M9 42c0-6 5-9 12-9h24c8 0 12 5 12 12v5c0 9-5 14-11 17H20C13 63 9 54 9 42z" />
        <path d="M10.5 46 9.5 10.5a7 7 0 0 1 14-.8L25 40z" />
        <rect x="24" y="23" width="13" height="23" rx="6.5" />
        <rect x="35" y="24.5" width="12.5" height="22" rx="6.2" />
        <rect x="45.5" y="27" width="11.5" height="19.5" rx="5.7" />
        <path d="M10 50c1-7 8-9 13-13 4-3 9-3 10 1 1 5-5 8-9 12-3 4-5 8-9 7-3 0-5-3-5-7z" />
        <rect x="13" y="64" width="40" height="17" rx="6" fill="url(#gh-c)" stroke="#431F94" />
      </g>
      {/* 유리에 비친 빛 */}
      <circle cx="45" cy="72.5" r="3" fill="#fff" fillOpacity=".92" />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeOpacity=".95"><path d="M13.6 11.5 14.6 31" strokeWidth="2.8" /><path d="M28.4 29v7M39.2 30v6M49.5 32.5v5" strokeWidth="2.2" /><path d="M18.5 69h14" strokeWidth="2" strokeOpacity=".7" /></g>
    </svg>
  );
}
