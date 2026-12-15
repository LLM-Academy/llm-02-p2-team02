import "./logout.css";

// 로그아웃 (팀 12/15 결정: 전담복지사는 왼쪽 메뉴 맨 아래 계정 칸, 생활지원사는 맨 위 오른쪽 글자). 로그인이 켜져 있을 때만 보여요.
export function LogoutText() {
  return <form method="post" action="/api/logout" className="lo-text"><button type="submit">로그아웃</button></form>;
}

export function AccountBox({ id, label }: { id: string; label: string }) {
  return (
    <div className="lo-box">
      <div className="lo-who"><i aria-hidden="true">{id.slice(0, 1)}</i><span><b>{label}</b><small>{id}</small></span></div>
      <form method="post" action="/api/logout"><button type="submit">로그아웃</button></form>
    </div>
  );
}
