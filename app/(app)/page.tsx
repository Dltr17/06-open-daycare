import { ComposerCard } from "@/components/home/ComposerCard";
import { FeedPosts } from "@/components/home/FeedPosts";
import { PageHeader } from "@/components/home/PageHeader";
import { SectionDivider } from "@/components/home/SectionDivider";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <PageHeader />
      <ComposerCard />
      <SectionDivider label="PUBLICADO HOY" />
      <FeedPosts />
    </div>
  );
}
