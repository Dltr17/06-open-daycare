"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CreatePostModal } from "./CreatePostModal";

interface PostComposerContext {
  openCreatePost: () => void;
}

type CloseListener = () => void;
type SubscribeToClose = (listener: CloseListener) => () => void;

const PostComposerContext = createContext<PostComposerContext | null>(null);
const CreatePostOpenContext = createContext(false);
const PostComposerCloseContext = createContext<SubscribeToClose | null>(null);

export function PostComposerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeListenersRef = useRef(new Set<CloseListener>());

  const openCreatePost = useCallback(() => {
    setOpen(true);
  }, []);

  const closeCreatePost = useCallback(() => {
    setOpen(false);
    for (const listener of closeListenersRef.current) {
      listener();
    }
  }, []);

  const subscribeToClose = useCallback<SubscribeToClose>((listener) => {
    closeListenersRef.current.add(listener);
    return () => {
      closeListenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo(() => ({ openCreatePost }), [openCreatePost]);

  return (
    <PostComposerContext.Provider value={value}>
      <PostComposerCloseContext.Provider value={subscribeToClose}>
        <CreatePostOpenContext.Provider value={open}>
          {children}
          <CreatePostModal open={open} onClose={closeCreatePost} />
        </CreatePostOpenContext.Provider>
      </PostComposerCloseContext.Provider>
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

export function useCreatePostOpen(): boolean {
  return useContext(CreatePostOpenContext);
}

export function useSubscribeToCreatePostClose(): SubscribeToClose {
  const context = useContext(PostComposerCloseContext);
  if (!context) {
    throw new Error(
      "useSubscribeToCreatePostClose must be used within PostComposerProvider",
    );
  }
  return context;
}
