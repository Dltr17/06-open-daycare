import { KidsHeader } from "@/components/kids/KidsHeader";
import { KidsSearch } from "@/components/kids/KidsSearch";

export default function KidsPage() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <KidsHeader />
      <KidsSearch />
    </div>
  );
}
