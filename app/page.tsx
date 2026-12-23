import { MobileTopBar } from "@/components/ui/MobileTopBar";
import { Sidebar } from "@/components/ui/Sidebar";
import { ComposerCard } from "@/components/home/ComposerCard";
import { PageHeader } from "@/components/home/PageHeader";
import { PostCard } from "@/components/home/PostCard";
import { SectionDivider } from "@/components/home/SectionDivider";
import { mockPosts } from "@/data/mock";

export default function Home() {
  return (
    <div className="flex min-h-dvh bg-cream">
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
            <PageHeader />
            <ComposerCard />
            <SectionDivider label="PUBLICADO HOY" />
            <div className="flex flex-col gap-4">
              {mockPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
