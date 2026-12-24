"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CreatePostModal } from "./CreatePostModal";

interface PostComposerContext {
  openCreatePost: () => void;
}

const PostComposerContext = createContext<PostComposerContext | null>(null);

export function PostComposerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const openCreatePost = useCallback(() => {
    setOpen(true);
  }, []);

  const closeCreatePost = useCallback(() => {
    setOpen(false);
  }, []);

  const value = useMemo(() => ({ openCreatePost }), [openCreatePost]);

  return (
    <PostComposerContext.Provider value={value}>
      {children}
      <CreatePostModal open={open} onClose={closeCreatePost} />
    </PostComposerContext.Provider>
  );
}

export function usePostComposer(): PostComposerContext {
  const context = useContext(PostComposerContext);
  if (!context) {
    throw new Error("usePostComposer must be used within PostComposerProvider");
  }
  return context;
}
