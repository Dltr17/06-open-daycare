import { ComposerCard } from "@/components/home/ComposerCard";
import { FeedPosts } from "@/components/home/FeedPosts";
import { PageHeader } from "@/components/home/PageHeader";
import { SectionDivider } from "@/components/home/SectionDivider";
import { requireAppUser } from "@/utils/supabase/auth";

export const instant = false;

export default async function Home() {
  const user = await requireAppUser();

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <PageHeader user={user} />
      <ComposerCard user={user} />
      <SectionDivider label="PUBLICADO HOY" />
      <FeedPosts />
    </div>
  );
}
