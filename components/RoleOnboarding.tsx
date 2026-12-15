import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import { IconBack, IconGo, IconGrid, IconList, IconPeople, IconReport, IconSend, IconWarn } from "@/components/icons";
import type { Role } from "@/lib/auth";
import styles from "./entry.module.css";

const guides = {
  caregiver: {
    label: "생활지원사",
    description: "안부를 확인하고, 달라진 점을 기록으로 남겨요.",
    steps: [
      { icon: IconPeople, title: "담당 어르신 고르기", text: "목록에서 방문하거나 전화할 어르신을 찾아요." },
      { icon: IconList, title: "방문·전화 후 메모 남기기", text: "달라진 점을 말하거나 직접 적고, 긴급 상황이 있다면 표시해요." },
      { icon: IconReport, title: "정리된 기록과 업무일지 확인하기", text: "AI가 정리한 내용을 직접 확인하고 기록을 저장해요." },
    ],
  },
  "social-worker": {
    label: "전담복지사",
    description: "새로 들어온 기록에서 오늘 먼저 챙길 일을 확인해요.",
    steps: [
      { icon: IconWarn, title: "긴급 상황 먼저 확인하기", text: "긴급으로 올라온 기록을 열어 상황과 보고 기한을 확인해요." },
      { icon: IconGrid, title: "오늘의 목록 살펴보기", text: "어르신을 먼저 챙겨야 하는 이유와 지난 기록을 함께 확인해요." },
      { icon: IconSend, title: "다음 돌봄 정하기", text: "필요하면 생활지원사에게 다시 확인을 요청하거나 연계 추천을 검토해요." },
    ],
  },
} as const;

export default function RoleOnboarding({ role }: { role: Role }) {
  const guide = guides[role];

  return (
    <>
      <AppHeader />
      <main className={styles.page}>
        <section className={styles.split}>
          <div className={styles.intro}>
            <h1>{guide.label}<br />{" "}사용 안내</h1>
            <p>{guide.description}</p>
          </div>
          <div className={styles.body}>
            <h2>이렇게 시작해요</h2>
            <ol className={styles.steps}>
              {guide.steps.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className={styles.icon}><Icon /></span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </li>
              ))}
            </ol>
            <div className={styles.actions}>
              <Link href="/login" className={styles.back}><IconBack />로그인 화면</Link>
              <Link href={`/${role}`} className="btn pri">{guide.label} 화면 시작<IconGo /></Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
