// 지금 받는 서비스 = 네모 카드 + 서비스마다 다른 아이콘 7가지 (채은 12/14). 이름은 제공계획서의 소분류 그대로
const ICONS: Record<string, string[]> = {
  "방문 안부확인": ["M3 11l9-8 9 8", "M5.5 9.5V20h13V9.5", "M10 20v-6h4v6"], // 집
  "전화 안부확인": ["M5 3.5h4l1.8 4.7-2.4 1.6a12 12 0 0 0 5.8 5.8l1.6-2.4 4.7 1.8v4a1.8 1.8 0 0 1-2 1.8A16.5 16.5 0 0 1 3.2 5.5 1.8 1.8 0 0 1 5 3.5z"], // 전화
  "지지·격려·공감": ["M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.2-8.5 11.2z"], // 하트
  "사회·재난대응 정보제공": ["M4 10v4h3l8 4.5v-13L7 10z", "M18.5 9a4.5 4.5 0 0 1 0 6", "M7.5 14.5l1 5h2.5l-1-3.8"], // 확성기
  "식사관리": ["M3.5 11.5h17a8.5 8.5 0 0 1-5 7.7V20.5h-7v-1.3a8.5 8.5 0 0 1-5-7.7z", "M9 8.5c-1-1.3 1-2.2 0-3.7", "M13.5 8.5c-1-1.3 1-2.2 0-3.7"], // 김 나는 밥그릇
  "청소관리": ["M19.5 3.5l-7 8", "M9.5 9.5l5.5 5", "M9.5 9.5C8 13 5.5 14.5 3.5 15l6.5 6c1.5-1 4-3 5-6.5", "M7 18l2-2"], // 빗자루
  "개별상담·프로그램": ["M12.5 4h-7A1.8 1.8 0 0 0 3.7 5.8v5A1.8 1.8 0 0 0 5.5 12.6V16l3.6-3.4h3.4a1.8 1.8 0 0 0 1.8-1.8v-5A1.8 1.8 0 0 0 12.5 4z", "M17.5 9.5h1a1.8 1.8 0 0 1 1.8 1.8v4.2a1.8 1.8 0 0 1-1.8 1.8V20l-3-2.7h-3a1.8 1.8 0 0 1-1.6-1"], // 말풍선 둘
};
export default function ServiceCards({ plan, stopped }: { plan: [group: string, name: string, per: string, n: string][]; stopped: boolean }) {
  return <div className={`svc ${stopped ? "off" : ""}`}>{plan.map(([group, name, per, n]) => (
    <div key={group + name} className="svc-c">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(ICONS[name] ?? ["M12 5v14", "M5 12h14"]).map((d) => <path key={d} d={d} />)}</svg>
      <p><span>{name}</span><b>{per} {n}회</b></p>
    </div>
  ))}</div>;
}
