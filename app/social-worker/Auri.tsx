"use client";
// 아우리 그림. 왼쪽 메뉴 · [연계 추천] 버튼 · 연계 추천 칸에서 같이 써요. 움직임을 줄인 기기에서는 멈춘 그림이 나와요
export const Auri = ({ className }: { className: string }) => <picture className={className}><source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" /><img src="/ai-bot.webp" alt="" width={128} height={128} /></picture>;

// 왼쪽 메뉴 아래 아우리 (혜림 12/16): 에이전트가 쉬면 흰빛 유리처럼 멈춰 있고, 일하면 움직이면서 "아우르는 중.." 이라고 말해요. 모양은 screens.css 의 .sb-*
export const SideAuri = ({ working }: { working: boolean }) => (
  <div className={`side-bot ${working ? "run" : ""}`}>
    <span className="sr-only" role="status">{working ? "에이전트가 일하는 중이에요" : ""}</span>
    <span className="sb-say" aria-hidden="true">아우르는 중<i>.</i><i>.</i></span>
    <Auri className="sb-live" />
    {/* 쉴 때: 멈춘 보라색 아우리 위에 흰 막 + 테두리에서 안쪽으로 번지는 흰빛. 흰색을 더 높이려면 floodOpacity 를 올려요 */}
    <svg className="sb-rest" viewBox="0 0 256 256" aria-hidden="true">
      <defs>
        <filter id="sbGlow" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feComponentTransfer in="SourceAlpha" result="inv"><feFuncA type="table" tableValues="1 0" /></feComponentTransfer>
          <feGaussianBlur in="inv" stdDeviation="15" result="b1" /><feComponentTransfer in="b1" result="wide"><feFuncA type="linear" slope="1.05" /></feComponentTransfer>
          <feGaussianBlur in="inv" stdDeviation="5" result="b2" /><feComponentTransfer in="b2" result="rim"><feFuncA type="linear" slope="2.4" /></feComponentTransfer>
          <feColorMatrix in="SourceGraphic" type="saturate" values="1.35" result="body" />
          <feFlood floodColor="#fff" floodOpacity=".24" result="veil" />
          <feFlood floodColor="#fff" result="white" />
          <feComposite in="white" in2="wide" operator="in" result="g1" /><feComposite in="white" in2="rim" operator="in" result="g2" />
          <feMerge result="all"><feMergeNode in="body" /><feMergeNode in="veil" /><feMergeNode in="g1" /><feMergeNode in="g2" /></feMerge>
          <feComposite in="all" in2="SourceAlpha" operator="in" />
        </filter>
        {/* 눈과 입만 골라서 흰 막 위에 또렷하게 */}
        <filter id="sbFace" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1.6 -.4 0 2" /><feComposite in2="SourceAlpha" operator="in" /></filter>
      </defs>
      <image href="/ai-bot-still.webp" width="256" height="256" filter="url(#sbGlow)" />
      <image href="/ai-bot-still.webp" width="256" height="256" filter="url(#sbFace)" />
    </svg>
  </div>
);
