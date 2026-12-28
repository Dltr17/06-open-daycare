"use client";

import { PostCard } from "./PostCard";
import { usePosts } from "./PostsProvider";

interface FeedPostsProps {
  canEdit: boolean;
}

export function FeedPosts({ canEdit }: FeedPostsProps) {
  const { posts } = usePosts();

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} canEdit={canEdit} />
      ))}
    </div>
  );
}
