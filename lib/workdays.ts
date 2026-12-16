// 쉬는 날(토·일·공휴일)이 기한이면 그 전 평일로 앞당겨요 (채은 12/14: 쉬는 날에는 아무도 없어서)
const WD = "일월화수목금토";
export const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const plus = (iso: string, n: number) => new Date(+utc(iso) + n * 864e5).toISOString().slice(0, 10);
export const md = (iso: string) => iso.split("-").slice(1).map(Number).join("/");
export const wd = (iso: string) => WD[utc(iso).getUTCDay()];
// 달력에 나오는 2026년 8월~2027년 공휴일 (2027년은 우주항공청 월력요항 보도로 확인, 12/14). 임시공휴일은 정해지면 더해요
const HOLIDAYS: Record<string, string> = {
  "2026-08-15": "광복절", "2026-08-17": "대체공휴일", "2026-09-24": "추석 연휴", "2026-09-25": "추석", "2026-09-26": "추석 연휴", "2026-10-03": "개천절", "2026-10-05": "대체공휴일", "2026-10-09": "한글날", "2026-12-25": "성탄절",
  "2027-01-01": "새해 첫날", "2027-02-06": "설 연휴", "2027-02-07": "설날", "2027-02-08": "설 연휴", "2027-02-09": "대체공휴일", "2027-03-01": "삼일절", "2027-05-01": "노동절", "2027-05-03": "대체공휴일", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날", "2027-06-06": "현충일", "2027-07-17": "제헌절", "2027-07-19": "대체공휴일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일", "2027-09-14": "추석 연휴", "2027-09-15": "추석", "2027-09-16": "추석 연휴", "2027-10-03": "개천절", "2027-10-04": "대체공휴일", "2027-10-09": "한글날", "2027-10-11": "대체공휴일", "2027-12-25": "성탄절", "2027-12-27": "대체공휴일",
};
export const holiday = (iso: string): string | undefined => HOLIDAYS[iso];
export const isOff = (iso: string) => "토일".includes(wd(iso)) || Boolean(holiday(iso));
export const workdayBefore = (iso: string) => { let d = iso; while (isOff(d)) d = plus(d, -1); return d; };
// due = 원래 기한 (앞당겼을 때만). 기한이 지난 것과, 앞당기면 오늘보다 앞이 되는 것은 그대로 둬요
export function toWorkday<T extends { iso: string; date: string; overdue?: boolean }>(c: T, today: string): T & { due?: string } {
  const day = workdayBefore(c.iso);
  return c.overdue || day === c.iso || day < today ? c : { ...c, iso: day, date: md(day), due: c.iso };
}
/** 그 달 달력에 나오는 날 (월요일부터 일요일까지 꽉 채워서). ym = "2026-12" */
export function monthDays(ym: string) {
  const first = `${ym}-01`, next = addMonth(ym, 1), start = plus(first, -((utc(first).getUTCDay() + 6) % 7)), out: string[] = [];
  for (let d = start; d < `${next}-01` || out.length % 7; d = plus(d, 1)) out.push(d);
  return out;
}
export const addMonth = (ym: string, n: number) => { const [y, m] = ym.split("-").map(Number), k = y * 12 + m - 1 + n; return `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`; };
