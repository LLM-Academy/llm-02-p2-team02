"use client";
// 아우리 그림. 왼쪽 메뉴 · [연계 추천] 버튼 · 연계 추천 칸에서 같이 써요. 움직임을 줄인 기기에서는 멈춘 그림이 나와요
export const Auri = ({ className }: { className: string }) => <picture className={className}><source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" /><img src="/ai-bot.webp" alt="" width={128} height={128} /></picture>;

// 왼쪽 메뉴 아래 아우리 (혜림 12/16 · 빨간 알림 12/17): 새 보고가 오면 원래 색으로 종과 같이 움직이고(누르면 보고 창), 긴급이 오면 빨갛게 변해 종과 같이 뛰어요(누르면 긴급 상황). 에이전트가 쉬면 흰빛 유리처럼 멈춰 있고, 일하면 움직이면서 "아우르는 중.." 이라고 말해요. 모양은 screens.css 의 .sb-*
export const SideAuri = ({ working, urgent, fresh, total, onOpen }: { working: boolean; urgent: number; fresh: number; total: number; onOpen: () => void }) => (
  <div className={`side-bot ${working ? "run" : ""} ${urgent ? "ring urgent" : fresh ? "ring" : ""}`}>
    <span className="sr-only" role="status">{working ? "에이전트가 일하는 중이에요" : urgent ? `긴급이 ${urgent}건 있어요` : fresh ? `새 보고가 ${fresh}건 왔어요` : ""}</span>
    {(urgent > 0 || total > 0) && <button className="sb-hit" aria-label={urgent ? `긴급 ${urgent}건 보기` : fresh ? `새 보고 ${fresh}건 보기` : `전담복지사 보고 ${total}건 보기`} title={urgent ? `긴급 ${urgent}건 · 눌러서 긴급 상황으로` : fresh ? `새 보고 ${fresh}건 · 눌러서 보기` : "전담복지사 보고 보기"} onClick={onOpen} />}
    {(urgent > 0 || fresh > 0) && <span className="sb-bell" aria-hidden="true"><svg viewBox="0 0 48 48"><defs><linearGradient id="sbBell" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#FFE9A8" /><stop offset=".5" stopColor="#FFC23D" /><stop offset="1" stopColor="#F08A1C" /></linearGradient></defs><circle cx="24" cy="40" r="5" fill="#D96A12" /><circle cx="24" cy="7" r="4" fill="#F5A62A" /><path d="M24 7c8 0 13 6 13 14 0 9 3 11 5 14 1 2 0 4-2 4H8c-2 0-3-2-2-4 2-3 5-5 5-14 0-8 5-14 13-14z" fill="url(#sbBell)" /><path d="M17 15c1.500-2.500 3.500-3.500 5.500-3.800" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".85" /></svg><b>{Math.min(urgent || fresh, 99)}{(urgent || fresh) > 99 && "+"}</b></span>}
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
        {/* 긴급일 때 빨간 톤: 밝기만 남기고 어두운 곳 → 진한 빨강, 밝은 곳 → 흰빛으로 다시 칠해요 (screens.css .side-bot.urgent) */}
        <filter id="sbRed" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" />
          <feComponentTransfer><feFuncR type="table" tableValues=".26 .62 .84 .93 1" /><feFuncG type="table" tableValues=".03 .08 .14 .26 .95" /><feFuncB type="table" tableValues=".08 .12 .2 .33 .96" /></feComponentTransfer></filter>
        {/* 눈과 입만 골라서 흰 막 위에 또렷하게 */}
        <filter id="sbFace" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1.6 -.4 0 2" /><feComposite in2="SourceAlpha" operator="in" /></filter>
      </defs>
      <image href="/ai-bot-still.webp" width="256" height="256" filter="url(#sbGlow)" />
      <image href="/ai-bot-still.webp" width="256" height="256" filter="url(#sbFace)" />
    </svg>
  </div>
);
