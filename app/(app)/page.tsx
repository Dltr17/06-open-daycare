import { ComposerCard } from "@/components/home/ComposerCard";
import { FeedPosts } from "@/components/home/FeedPosts";
import { PageHeader } from "@/components/home/PageHeader";
import { SectionDivider } from "@/components/home/SectionDivider";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { getPostsData } from "@/utils/supabase/posts";

export const instant = false;

export default async function Home() {
  const user = await requireAppUser();
  const canEdit = isStaffRole(user.role);
  const posts = await getPostsData();

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <PageHeader user={user} />
      {canEdit ? <ComposerCard user={user} /> : null}
      <SectionDivider label="PUBLICADO HOY" />
      <FeedPosts posts={posts} canEdit={canEdit} />
    </div>
  );
}
