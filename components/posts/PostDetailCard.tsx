import Link from "next/link";
import { PostKindBadge } from "@/components/home/PostKindBadge";
import {
  ArrowLeftIcon,
  CommentIcon,
  HeartIcon,
  MegaphoneIcon,
  PhotoIcon,
  SendIcon,
} from "@/components/ui/icons";
import type { FeedPost } from "@/utils/supabase/posts";

interface PostDetailCardProps {
  post: FeedPost;
  daycareName: string;
  viewerInitial: string;
}

const likeAvatarColors = ["bg-[#F8D2DE]", "bg-[#F7E7A6]", "bg-[#CFEBD8]"];

export function PostDetailCard({
  post,
  daycareName,
  viewerInitial,
}: PostDetailCardProps) {
  const isAnnouncement = post.kind === "announcement";
  const photoCount = post.photos.length;
  const headerLine = `${post.time} · ${post.authorName} · ${post.roomName ?? daycareName}`;

  return (
    <div className="mx-auto w-full max-w-[680px] px-4 pt-6 pb-10 sm:px-10 sm:pt-[34px]">
      <Link
        href="/"
        className="mb-[18px] flex items-center gap-[7px] text-[14px] font-bold text-soft"
      >
        <ArrowLeftIcon />
        Volver al feed
      </Link>

      <section className="rounded-[22px] border border-line bg-surface px-[26px] py-6 shadow-[0_6px_22px_-14px_rgba(120,90,60,0.5)]">
        <div className="mb-4 flex items-center gap-[13px]">
          <div
            className={`flex h-12 w-12 flex-none items-center justify-center rounded-full font-display text-[18px] font-semibold ${
              isAnnouncement
                ? "bg-announcement-bg text-announcement-ink"
                : "bg-child-avatar text-child-avatar-ink"
            }`}
          >
            {isAnnouncement ? <MegaphoneIcon /> : post.authorInitial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display text-[17px] font-semibold text-ink">
              {post.authorName}
            </div>
            <div className="text-[13px] text-muted">{headerLine}</div>
          </div>
          <PostKindBadge kind={post.kind} />
        </div>

        <p className="m-0 mb-1 text-[16px] leading-[1.6] text-post-body">
          {post.body}
        </p>

        {photoCount > 0 ? (
          <div
            className={`mt-4 grid gap-2 ${
              photoCount === 1
                ? "grid-cols-1"
                : photoCount === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
            }`}
          >
            {post.photos.map((photo) => {
              const photoLabel = `Foto · ${photo.position + 1} de ${photoCount}`;

              return (
                <Link
                  key={photo.id}
                  href={`/posts/${post.id}/photos/${photo.id}`}
                  aria-label={`Ver ${photoLabel.toLowerCase()}`}
                  className={`flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[16px] border-[1.5px] border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290] ${
                    photo.url ? "border-solid" : "border-dashed"
                  } ${photoCount === 1 ? "h-[280px]" : "h-[200px]"}`}
                >
                  {photo.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.url}
                      alt={photoLabel}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <PhotoIcon width={34} height={34} strokeWidth={1.6} />
                      <span className="text-[14px]">{photoLabel}</span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ) : null}

        <div className="mt-[18px] flex items-center gap-[10px] text-[14px] text-soft">
          <span className="flex items-center" aria-hidden="true">
            {likeAvatarColors.map((color, index) => (
              <span
                key={color}
                className={`h-6 w-6 rounded-full border-2 border-surface ${color} ${
                  index > 0 ? "-ml-[9px]" : ""
                }`}
              />
            ))}
          </span>
          A 0 personas les gusta
        </div>

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            disabled
            className="flex flex-1 cursor-default items-center justify-center gap-[9px] rounded-[14px] border-[1.5px] border-[#F2A78E] bg-[#FBD8CC] px-[13px] py-[13px] text-[15px] font-extrabold text-[#D9583C]"
          >
            <HeartIcon />
            Me encanta
          </button>
          <div className="flex flex-1 items-center justify-center gap-[9px] rounded-[14px] border-[1.5px] border-line bg-surface px-[13px] py-[13px] text-[15px] font-extrabold text-nav">
            <CommentIcon />
            Comentar
          </div>
        </div>
      </section>

      <div className="my-6 mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
        COMENTARIOS · 0
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 bg-cream py-2">
        <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#C9B6E8] font-display text-[15px] font-semibold text-white">
          {viewerInitial}
        </div>
        <input
          disabled
          placeholder="Escribí un comentario…"
          aria-label="Escribí un comentario…"
          className="min-w-0 flex-1 rounded-[14px] border-[1.5px] border-line bg-white px-4 py-[13px] text-[15px] text-ink placeholder:text-[#B6A99B] disabled:cursor-default"
        />
        <div className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-[14px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white">
          <SendIcon />
        </div>
      </div>
    </div>
  );
}
