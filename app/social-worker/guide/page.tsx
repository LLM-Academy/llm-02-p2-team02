import type { Metadata } from "next";
import RoleOnboarding from "@/components/RoleOnboarding";
import { SERVICE } from "@/lib/brand";

export const metadata: Metadata = { title: `전담복지사 사용 안내 · ${SERVICE.name}` };

export default function SocialWorkerGuidePage() {
  return <RoleOnboarding role="social-worker" />;
}
