import { io } from "next/cache";
import { notFound } from "next/navigation";
import { PostDetailCard } from "@/components/posts/PostDetailCard";
import { requireAppUser } from "@/utils/supabase/auth";
import { getPostById } from "@/utils/supabase/posts";

export const instant = false;

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PostDetailPage({
  params,
}: PostDetailPageProps) {
  await io();
  const { id } = await params;
  const [post, user] = await Promise.all([getPostById(id), requireAppUser()]);

  if (!post) {
    notFound();
  }

  return (
    <PostDetailCard
      post={post}
      daycareName={user.daycare.name}
      viewerInitial={user.initial}
    />
  );
}
