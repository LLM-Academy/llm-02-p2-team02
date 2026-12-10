import elder001 from "../data/E-001.json" with { type: "json" };

// 가상 어르신만 넣어요. 더할 때는 data/ 에 파일을 만들고 여기에 적어요.
export const elders = [elder001];
export type Elder = (typeof elders)[number];
export const findElder = (id: unknown) => elders.find((e) => e.사례번호 === id);
