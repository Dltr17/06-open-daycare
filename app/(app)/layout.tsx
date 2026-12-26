import { Suspense, type ReactNode } from "react";
import { PostComposerProvider } from "@/components/home/PostComposerProvider";
import { PostsProvider } from "@/components/home/PostsProvider";
import { ChildrenProvider } from "@/components/kids/ChildrenProvider";
import { MobileTopBar } from "@/components/ui/MobileTopBar";
import { Sidebar } from "@/components/ui/Sidebar";
import { requireAuth } from "@/utils/supabase/auth";

interface AppLayoutProps {
  children: ReactNode;
}

async function AuthenticatedShell({ children }: AppLayoutProps) {
  await requireAuth();

  return (
    <ChildrenProvider>
      <PostsProvider>
        <PostComposerProvider>
          <div className="flex min-h-dvh bg-cream">
            <Sidebar />
            <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
              <MobileTopBar />
              <main className="min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
                {children}
              </main>
            </div>
          </div>
        </PostComposerProvider>
      </PostsProvider>
    </ChildrenProvider>
  );
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-cream" />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
