import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CloseIcon, PhotoIcon } from "@/components/ui/icons";
import { requireAppUser } from "@/utils/supabase/auth";
import { getPostPhoto } from "@/utils/supabase/posts";

export const instant = false;

interface PostPhotoPageProps {
  params: Promise<{ id: string; photoId: string }>;
}

export default async function PostPhotoPage({ params }: PostPhotoPageProps) {
  await io();
  const { id, photoId } = await params;
  const [result, user] = await Promise.all([
    getPostPhoto(id, photoId),
    requireAppUser(),
  ]);

  if (!result) {
    notFound();
  }

  const { post, photo } = result;
  const photoLabel = `Foto · ${photo.position + 1} de ${post.photos.length}`;
  const headerLine = `${post.time} · ${post.authorName} · ${post.roomName ?? user.daycare.name}`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#1A1714] text-white">
      <div className="flex items-center justify-between px-[26px] py-[22px]">
        <Link
          href={`/posts/${post.id}`}
          aria-label="Cerrar foto y volver a la publicación"
          className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-white/14 text-white"
        >
          <CloseIcon />
        </Link>
        <div className="min-w-0 flex-1 px-3 text-center">
          <div className="font-display text-[16px] font-semibold">
            {post.authorName}
          </div>
          <div className="text-[13px] text-white/60">{headerLine}</div>
        </div>
        <div className="h-[42px] w-[42px] flex-none" aria-hidden="true" />
      </div>

      <div className="flex flex-1 items-center justify-center px-[26px]">
        <div className="flex aspect-[4/3] w-full max-w-[760px] flex-col items-center justify-center gap-3 overflow-hidden rounded-[20px] border-[1.5px] border-dashed border-white/16 bg-gradient-to-br from-[#2A2521] to-[#211D19] text-white/40">
          {photo.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.url}
              alt={photoLabel}
              className="h-full w-full object-contain"
            />
          ) : (
            <>
              <PhotoIcon width={48} height={48} strokeWidth={1.4} />
              <span className="text-[15px]">{photoLabel}</span>
            </>
          )}
        </div>
      </div>

      <div className="px-[26px] pt-6 pb-[34px] text-center">
        <p className="mx-auto m-0 max-w-[560px] text-[15px] leading-[1.55] text-white/85">
          {post.body}
        </p>
      </div>
    </div>
  );
}
