import type { FeedPost } from "@/utils/supabase/posts";
import { PostCard } from "./PostCard";

interface FeedPostsProps {
  posts: FeedPost[];
  canEdit: boolean;
}

export function FeedPosts({ posts, canEdit }: FeedPostsProps) {
  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} canEdit={canEdit} />
      ))}
    </div>
  );
}
