import { Sidebar } from "@/components/ui/Sidebar";

export default function Home() {
  return (
    <div className="flex min-h-dvh bg-cream">
      <Sidebar />
      <main className="h-dvh min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20" />
      </main>
    </div>
  );
}
