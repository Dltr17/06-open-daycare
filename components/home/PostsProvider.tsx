"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  currentUser,
  mockPosts,
  type Post,
  type PostKind,
} from "@/data/mock";

export interface NewPostInput {
  audienceChildIds: string[];
  wholeRoom: boolean;
  kind: PostKind;
  body: string;
  photoCount: number;
}

interface PostsStore {
  posts: Post[];
  addPost: (input: NewPostInput) => Post;
}

const PostsContext = createContext<PostsStore | null>(null);

function formatLocalTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function nextPostId(existingPosts: Post[]): string {
  const highest = existingPosts.reduce((max, post) => {
    const match = /^post-(\d+)$/.exec(post.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `post-${highest + 1}`;
}

export function PostsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(mockPosts);

  const addPost = useCallback(
    (input: NewPostInput) => {
      const created: Post = {
        id: nextPostId(posts),
        kind: input.kind,
        author: currentUser.name,
        initial: currentUser.initial,
        time: formatLocalTime(),
        audience: input.wholeRoom ? "toda la sala" : "",
        body: input.body.trim().replace(/\s+/g, " "),
        likes: 0,
        comments: 0,
        ...(input.photoCount > 0
          ? {
              photoLabel: `Foto · ${input.photoCount} ${input.photoCount === 1 ? "imagen adjunta" : "imágenes adjuntas"}`,
              photoCount: input.photoCount,
            }
          : {}),
      };

      setPosts((current) => [created, ...current]);
      return created;
    },
    [posts],
  );

  const value = useMemo(() => ({ posts, addPost }), [posts, addPost]);

  return (
    <PostsContext.Provider value={value}>{children}</PostsContext.Provider>
  );
}

export function usePosts(): PostsStore {
  const store = useContext(PostsContext);
  if (!store) {
    throw new Error("usePosts must be used within PostsProvider");
  }
  return store;
}
