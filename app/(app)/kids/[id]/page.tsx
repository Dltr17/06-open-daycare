import Link from "next/link";
import { notFound } from "next/navigation";
import { children } from "@/data/mock";
import { AllergyNotice } from "@/components/kids/AllergyNotice";
import { ChildInfoCard } from "@/components/kids/ChildInfoCard";
import { ChildProfileHeader } from "@/components/kids/ChildProfileHeader";
import { LinkedParentsCard } from "@/components/kids/LinkedParentsCard";
import { ArrowLeftIcon, SunIcon } from "@/components/ui/icons";

export const instant = false;

interface ChildProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function ChildProfilePage({
  params,
}: ChildProfilePageProps) {
  const { id } = await params;
  const child = children.find((item) => item.id === id);

  if (!child) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[820px] px-4 pt-6 pb-20 lg:px-10 lg:pt-[34px] lg:pb-20">
      <Link
        href="/kids"
        className="mb-5 flex items-center gap-[7px] text-[14px] font-bold text-soft"
      >
        <ArrowLeftIcon />
        Volver a Niños
      </Link>

      <div className="flex flex-wrap items-start gap-[26px]">
        <div className="flex min-w-0 flex-1 basis-[300px] flex-col gap-[18px]">
          <ChildProfileHeader child={child} />
          <AllergyNotice child={child} />
          <ChildInfoCard child={child} />
        </div>

        <div className="flex w-full flex-none flex-col gap-[14px] md:w-[300px]">
          <a
            href="#"
            className="flex w-full items-center justify-center gap-[9px] rounded-[14px] bg-ink p-[13px] text-[15px] font-extrabold text-white"
          >
            <SunIcon width={18} height={18} />
            Resumen del día
          </a>
          <LinkedParentsCard parents={child.parents} />
        </div>
      </div>
    </div>
  );
}
