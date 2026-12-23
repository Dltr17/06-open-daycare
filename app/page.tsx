import { MobileTopBar } from "@/components/ui/MobileTopBar";
import { Sidebar } from "@/components/ui/Sidebar";

export default function Home() {
  return (
    <div className="flex min-h-dvh bg-cream">
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20" />
        </main>
      </div>
    </div>
  );
}
