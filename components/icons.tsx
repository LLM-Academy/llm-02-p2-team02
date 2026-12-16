// 화면에서 쓰는 작은 아이콘 (선 아이콘, 글자와 함께 써요)
export const IconBack = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
);
export const IconGo = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
);
export const IconMic = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
);
export const IconStop = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="#fff" /></svg>
);
export const IconCheck = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" opacity=".15" /><path d="M8 12.5l2.7 2.7L16 9.8" /></svg>
);
export const IconPencil = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11z" /></svg>
);
export const IconWhy = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand-500)" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v5M12 16.5v.5" /></svg>
);
export const IconPin = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
export const IconWarn = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></svg>
);
export const IconInbox = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 13l2.5-8h13L21 13v6H3z" /><path d="M3 13h5l1.5 2.5h5L16 13h5" /></svg>
);

/* ---- 전담복지사 대시보드 메뉴·요약 카드 (12/11) ---- */
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const IconGrid = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></svg>
);
export const IconCalendar = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
);
export const IconReport = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 13h6M9 17h4" /></svg>
);
export const IconPhone = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 17.5h2" /></svg>
);
export const IconHome = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" /></svg>
);
export const IconReset = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" /></svg>
);
export const IconList = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></svg>
);
export const IconClock = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...line} aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const IconSend = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" /></svg>
);
export const IconRooms = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M3 11l5-4.5 5 4.5M4.5 10v9.5h7V10M13 11.5l4-3.5 4 3.5M14 10.8V19.5h6v-8.7" /><path d="M7 19.5v-4h2v4M16 19.5v-3h2v3" /></svg>
);
export const IconPeople = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.6c1.9.9 3 2.8 3 5.4" /></svg>
);
/* 최근 기록의 연락 방법 (혜림 12/16). 그림은 '지금 받는 서비스' 카드의 수화기·집과 같아요 */
export const IconCall = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M5 3.5h4l1.8 4.7-2.4 1.6a12 12 0 0 0 5.8 5.8l1.6-2.4 4.7 1.8v4a1.8 1.8 0 0 1-2 1.8A16.5 16.5 0 0 1 3.2 5.5 1.8 1.8 0 0 1 5 3.5z" /></svg>
);
export const IconVisit = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M3 11l9-8 9 8M5.5 9.5V20h13V9.5M10 20v-6h4v6" /></svg>
);
export const IconLink = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L11.8 6.5" /><path d="M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.3-1.3" /></svg>
);
