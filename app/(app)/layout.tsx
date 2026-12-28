import { Suspense, type ReactNode } from "react";
import { PostComposerProvider } from "@/components/home/PostComposerProvider";
import { ChildrenProvider } from "@/components/kids/ChildrenProvider";
import { MobileTopBar } from "@/components/ui/MobileTopBar";
import { Sidebar } from "@/components/ui/Sidebar";
import { requireAppUser } from "@/utils/supabase/auth";
import { getKidsData } from "@/utils/supabase/kids";

interface AppLayoutProps {
  children: ReactNode;
}

async function AuthenticatedShell({ children }: AppLayoutProps) {
  const appUser = await requireAppUser();
  const { children: kids } = await getKidsData();

  return (
    <ChildrenProvider>
      <PostComposerProvider childrenList={kids}>
        <div className="flex min-h-dvh bg-cream">
          <Sidebar user={appUser} />
          <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <MobileTopBar user={appUser} />
            <main className="min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
              {children}
            </main>
          </div>
        </div>
      </PostComposerProvider>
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
