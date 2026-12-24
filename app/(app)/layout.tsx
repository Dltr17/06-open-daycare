import type { ReactNode } from "react";
import { PostsProvider } from "@/components/home/PostsProvider";
import { ChildrenProvider } from "@/components/kids/ChildrenProvider";
import { MobileTopBar } from "@/components/ui/MobileTopBar";
import { Sidebar } from "@/components/ui/Sidebar";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-dvh bg-cream">
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
          <ChildrenProvider>
            <PostsProvider>{children}</PostsProvider>
          </ChildrenProvider>
        </main>
      </div>
    </div>
  );
}
