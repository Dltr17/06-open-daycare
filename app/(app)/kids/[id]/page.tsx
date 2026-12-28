import { notFound } from "next/navigation";
import { ChildProfileView } from "@/components/kids/ChildProfileView";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { getChildProfile } from "@/utils/supabase/kids";

export const instant = false;

interface ChildProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function ChildProfilePage({
  params,
}: ChildProfilePageProps) {
  const { id } = await params;
  const [profile, user] = await Promise.all([
    getChildProfile(id),
    requireAppUser(),
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <ChildProfileView
      child={profile.child}
      room={profile.room}
      parents={profile.parents}
      canManage={isStaffRole(user.role)}
    />
  );
}
