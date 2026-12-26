"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { mockPosts, type Post } from "@/data/mock";
import type { AppUser } from "@/utils/user";
import { useChildren } from "@/components/kids/ChildrenProvider";
import {
  buildPost,
  hasPostValidationErrors,
  postErrorMessages,
  validateNewPost,
  type NewPostInput,
} from "./postFormat";

export type { NewPostInput };

interface PostsStore {
  posts: Post[];
  addPost: (input: NewPostInput) => Post;
}

const PostsContext = createContext<PostsStore | null>(null);

interface PostsProviderProps {
  user: AppUser;
  children: ReactNode;
}

export function PostsProvider({ user, children }: PostsProviderProps) {
  const [posts, setPosts] = useState<Post[]>(mockPosts);
  const { children: childrenList } = useChildren();

  const addPost = useCallback(
    (input: NewPostInput) => {
      const errors = validateNewPost(input);
      if (hasPostValidationErrors(errors)) {
        throw new Error(
          errors.audience ??
            errors.kind ??
            errors.body ??
            postErrorMessages.audience,
        );
      }

      const created = buildPost(input, posts, childrenList, user);
      setPosts((current) => [created, ...current]);
      return created;
    },
    [posts, childrenList, user],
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
