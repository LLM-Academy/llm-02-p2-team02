"use client";
// 아우리 그림. 왼쪽 메뉴 · [연계 추천] 버튼 · 연계 추천 칸에서 같이 써요. 움직임을 줄인 기기에서는 멈춘 그림이 나와요
export const Auri = ({ className }: { className: string }) => <picture className={className}><source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" /><img src="/ai-bot.webp" alt="" width={128} height={128} /></picture>;

// 왼쪽 메뉴 아래 아우리 (혜림 12/16): 에이전트가 쉬면 얼음처럼 굳어 있고, 일하면 움직이면서 "아우르는 중.." 이라고 말해요. 모양은 screens.css 의 .sb-*
export const SideAuri = ({ working }: { working: boolean }) => (
  <div className={`side-bot ${working ? "run" : ""}`}>
    <span className="sr-only" role="status">{working ? "에이전트가 일하는 중이에요" : ""}</span>
    <span className="sb-say" aria-hidden="true">아우르는 중<i>.</i><i>.</i></span>
    <Auri className="sb-live" />
    <span className="sb-ice" aria-hidden="true">
      <picture><img src="/ai-bot-still.webp" alt="" width={128} height={128} /></picture>
      <svg viewBox="0 0 256 256">
        <defs>
          <linearGradient id="sbIce" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset=".45" stopColor="#CFE6FF" stopOpacity=".18" /><stop offset="1" stopColor="#86B4F2" stopOpacity=".5" /></linearGradient>
          <linearGradient id="sbGl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="256" height="256" fill="url(#sbIce)" />
        {/* 깎인 면 */}
        <path d="M60 10 128 34 92 92 52 72Z" fill="#fff" opacity=".55" />
        <path d="M128 34 250 50 182 92 92 92Z" fill="#fff" opacity=".22" />
        <path d="M250 50 250 120 196 150 182 92Z" fill="#6E9FE6" opacity=".26" />
        <path d="M52 72 92 92 74 160 0 160Z" fill="#A9CCFA" opacity=".3" />
        <path d="M0 160 74 160 104 200 70 226 10 210Z" fill="#fff" opacity=".42" />
        <path d="M74 160 196 150 168 190 104 200Z" fill="#8DB6F0" opacity=".2" />
        <path d="M196 150 230 250 150 250 168 190Z" fill="#fff" opacity=".4" />
        <path d="M104 200 168 190 150 250 70 226Z" fill="#6E9FE6" opacity=".28" />
        {/* 모서리와 금 */}
        <g fill="none" stroke="#fff" strokeLinejoin="round" strokeLinecap="round">
          <path d="M60 10 92 92 182 92 250 50M128 34 92 92 52 72M92 92 74 160 104 200 168 190 196 150 182 92M74 160H0M104 200 70 226M168 190 150 250M196 150 250 120M196 150 230 250" strokeWidth="2.4" opacity=".85" />
          <path d="M212 76 206 98 219 108 212 128M42 136 54 148 48 166 60 178M176 206 188 214 184 230" strokeWidth="1.8" opacity=".95" />
          <path d="M72 34 64 58M84 30 80 42" strokeWidth="6" opacity=".95" />
        </g>
        <path className="glint" d="M40-10H92L50 266H-2Z" fill="url(#sbGl)" />
      </svg>
    </span>
  </div>
);
