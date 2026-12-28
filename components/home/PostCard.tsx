import {
  CommentIcon,
  HeartIcon,
  MegaphoneIcon,
} from "@/components/ui/icons";
import type { FeedPost } from "@/utils/supabase/posts";
import { PostKindBadge } from "./PostKindBadge";

interface PostCardProps {
  post: FeedPost;
  canEdit: boolean;
}

export function PostCard({ post, canEdit }: PostCardProps) {
  const isAnnouncement = post.kind === "announcement";

  return (
    <article className="rounded-[20px] border border-line bg-surface px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,0.5)]">
      <div className="mb-[14px] flex items-center gap-3">
        <div
          className={`flex h-11 w-11 flex-none items-center justify-center rounded-full font-display text-[17px] font-semibold ${
            isAnnouncement
              ? "bg-announcement-bg text-announcement-ink"
              : "bg-child-avatar text-child-avatar-ink"
          }`}
        >
          {isAnnouncement ? <MegaphoneIcon /> : post.authorInitial}
        </div>
        <div className="flex-1">
          <div className="font-display text-[16.5px] font-semibold text-ink">
            {post.authorName}
          </div>
          <div className="text-[12.5px] text-muted">
            {canEdit && post.authorIsCurrentUser
              ? `${post.time} · publicado por vos`
              : post.time}
          </div>
        </div>
        <PostKindBadge kind={post.kind} />
      </div>

      <div className="mb-2.5 text-[12.5px] text-muted">
        Para: {post.audience}
      </div>
      <p className="m-0 text-[15.5px] leading-[1.55] text-post-body">
        {post.body}
      </p>

      {post.photos.length > 0 ? (
        <div
          className={`mt-[14px] grid gap-2 ${
            post.photos.length === 1
              ? "grid-cols-1"
              : post.photos.length === 2
                ? "grid-cols-2"
                : "grid-cols-3"
          }`}
        >
          {post.photos.slice(0, 3).map((photo, index) => (
            <a
              key={photo.id}
              href="#"
              aria-label={`Ver foto ${index + 1} de la publicación`}
              className="block overflow-hidden rounded-[16px] border border-[#ECE0D0] bg-[#F4ECE1]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`Foto ${index + 1} de la publicación`}
                loading="lazy"
                className={`w-full object-cover ${
                  post.photos.length === 1 ? "h-[200px]" : "h-[130px]"
                }`}
              />
            </a>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex items-center gap-[18px] border-t border-post-line pt-[14px]">
        <span className="flex items-center gap-[7px] text-[14px] font-bold text-coral">
          <HeartIcon />
          0
        </span>
        <a
          href="#"
          className="flex items-center gap-[7px] text-[14px] font-bold text-soft"
        >
          <CommentIcon />0
        </a>
        <span className="flex-1" />
        {canEdit ? (
          <a href="#" className="text-[14px] font-extrabold text-coral-deep">
            Editar
          </a>
        ) : null}
      </div>
    </article>
  );
}
