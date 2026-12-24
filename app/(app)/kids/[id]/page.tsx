import { notFound } from "next/navigation";
import { children as mockChildren } from "@/data/mock";
import { ChildProfileView } from "@/components/kids/ChildProfileView";

export const instant = false;

interface ChildProfilePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}

export default async function ChildProfilePage({
  params,
  searchParams,
}: ChildProfilePageProps) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const isMockChild = mockChildren.some((child) => child.id === id);

  if (!isMockChild && created !== "1") {
    notFound();
  }

  return <ChildProfileView id={id} />;
}
