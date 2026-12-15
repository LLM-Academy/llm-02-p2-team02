import type { Metadata } from "next";
import RoleOnboarding from "@/components/RoleOnboarding";
import { SERVICE } from "@/lib/brand";

export const metadata: Metadata = { title: `생활지원사 사용 안내 · ${SERVICE.name}` };

export default function CaregiverGuidePage() {
  return <RoleOnboarding role="caregiver" />;
}
