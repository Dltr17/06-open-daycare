"use client";

import { PostCard } from "./PostCard";
import { usePosts } from "./PostsProvider";

export function FeedPosts() {
  const { posts } = usePosts();

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
