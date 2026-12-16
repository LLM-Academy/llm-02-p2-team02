// 긴급 카드: 생활지원사 메모에서 신고·보고·연락을 했다고 적혔는지 찾아요 (낱말 규칙 · AI 아님, 채은 12/14)
// 했음 = "했다"고 적혀 있음 / 확인 = 이야기는 나오는데 했는지 분명하지 않음 (예: "119 불러야 할까요") / 없음 = 메모에 안 나옴
export type StepState = "했음" | "확인" | "없음";
type Rule = { name: string; about: RegExp; did: RegExp };
const DONE = "(함|했|하였|하셨|드렸|드림|드리고|하고)";
const CALL = `(연락|전화|통화|보고)(을|를)? ?${DONE}|알렸|알림|알려 ?드`;
const TO = "[^.]{0,6}?(께|한테|에게|이랑|랑|과|와|하고|에)[^.]{0,14}?";
const N119 = "(?<![\\d-])11[29](?!\\d)";
const FAMILY = "(따님|아드님|딸|아들|며느님|며느리|사위|손자|손녀|동생|조카|보호자|가족)";
const CENTER = "(전담|센터|기관|복지사)";
const RULES: Rule[] = [
  { name: "119·112 신고", about: new RegExp(`${N119}|구급차|구급대|경찰`), did: new RegExp(`(${N119}|구급차|구급대|경찰)[^.]{0,12}?(불렀|불러서|불러 ?드|부름|부르고|(신고|연락|전화)(을|를)? ?${DONE}|출동|왔|오셨|도착)`) },
  { name: "기관 보고", about: new RegExp(`${CENTER}[^.]*(연락|전화|통화|보고|알[렸림려])`), did: new RegExp(`${CENTER}${TO}(${CALL}|말씀 ?(드렸|드림))`) },
  { name: "보호자 연락", about: new RegExp(`${FAMILY}[^.]*(연락|전화|통화|알[렸림려])`), did: new RegExp(`${FAMILY}${TO}(${CALL})`) },
];
// 아직 안 했거나 할 예정인 말이 있으면 "했음"으로 보지 않아요
const NOT_YET = /아직|겠|해야|불러야|려고|할까|부를까|예정|생각|마라|말라|거부|거절|싫|안 ?(불|했|함|하|받|됐|돼)|못 ?(불|했|함|하|받)|않/;
export function emergencySteps(text: string): { name: string; state: StepState }[] {
  const lines = text.split(/(?<=[.?!])\s+|\n+/);
  return RULES.map(({ name, about, did }) => {
    // "전화 안 받아서 119 불렀어요"처럼 앞부분의 "안 받아서"는 신고와 상관없어서, 했다는 말이 든 부분만 봐요
    const yes = lines.some((s) => { const m = did.exec(s); return Boolean(m) && !NOT_YET.test(s.slice(m!.index).replace(/불렀고.*|했고.*|드렸고.*/, "")); });
    return { name, state: yes ? "했음" : lines.some((s) => about.test(s)) ? "확인" : "없음" };
  });
}
