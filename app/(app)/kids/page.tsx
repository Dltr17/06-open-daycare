/* eslint-disable react/no-children-prop -- data prop name fixed by SPEC 12 */
import { KidsDirectory } from "@/components/kids/KidsDirectory";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { getKidsData } from "@/utils/supabase/kids";

export const instant = false;

export default async function KidsPage() {
  const [{ rooms, children }, user] = await Promise.all([
    getKidsData(),
    requireAppUser(),
  ]);
  const canManage = isStaffRole(user.role);

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <KidsDirectory
        rooms={rooms}
        children={children}
        canManage={canManage}
      />
    </div>
  );
}
