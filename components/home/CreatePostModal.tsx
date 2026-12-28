/* eslint-disable jsx-a11y/role-supports-aria-props -- SPEC 06 requires aria-invalid on role="group" containers */
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { POST_KIND_OPTIONS, type PostKind } from "@/data/mock";
import { childAvatarToneStyles } from "@/components/kids/avatarTones";
import { CloseIcon, PhotoIcon, PlusIcon } from "@/components/ui/icons";
import { createPost } from "@/app/(app)/actions";
import { validateNewPost } from "./postFormat";
import {
  MAX_POST_PHOTOS,
  preparePostPhotos,
  type OptimizedPhoto,
} from "./photoUpload";
import type { ComposerChild } from "./PostComposerProvider";

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
  childrenList: ComposerChild[];
}

interface ModalErrors {
  audience?: string;
  kind?: string;
  body?: string;
  form?: string;
}

type ErrorKey = keyof ModalErrors;

const labelClassName =
  "mb-[10px] block text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]";
const errorClassName = "mt-1.5 text-[12.5px] font-bold text-accent";
const activeAudienceChipClassName =
  "border-[1.5px] border-[#3F362E] bg-[#3F362E] text-white";
const inactiveAudienceChipClassName =
  "border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]";

function revokePhotoUrls(photos: OptimizedPhoto[]) {
  for (const photo of photos) {
    URL.revokeObjectURL(photo.previewUrl);
  }
}

export function CreatePostModal({
  open,
  onClose,
  childrenList,
}: CreatePostModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const firstAudienceChipRef = useRef<HTMLButtonElement>(null);
  const wholeRoomChipRef = useRef<HTMLButtonElement>(null);
  const firstKindChipRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedChildIds, setSelectedChildIds] = useState<string[]>([]);
  const [wholeRoom, setWholeRoom] = useState(false);
  const [kind, setKind] = useState<PostKind | null>(null);
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<OptimizedPhoto[]>([]);
  const photosRef = useRef<OptimizedPhoto[]>([]);
  const [errors, setErrors] = useState<ModalErrors>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoWarning, setPhotoWarning] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updatePhotos(next: OptimizedPhoto[]) {
    photosRef.current = next;
    setPhotos(next);
  }

  function clearPhotos() {
    revokePhotoUrls(photosRef.current);
    updatePhotos([]);
  }

  function resetForm() {
    setSelectedChildIds([]);
    setWholeRoom(false);
    setKind(null);
    setBody("");
    setErrors({});
    setPhotoError(null);
    setPhotoWarning(null);
    setUploadNotice(null);
    clearPhotos();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) {
      return;
    }

    setSelectedChildIds([]);
    setWholeRoom(false);
    setKind(null);
    setBody("");
    setErrors({});
    setPhotoError(null);
    setPhotoWarning(null);
    setUploadNotice(null);
    revokePhotoUrls(photosRef.current);
    photosRef.current = [];
    setPhotos([]);

    triggerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog.open) {
      dialog.showModal();
    }
    (firstAudienceChipRef.current ?? wholeRoomChipRef.current)?.focus();

    const previousBodyOverflow = document.body.style.overflow;
    const main = document.querySelector("main");
    const previousMainOverflow = main?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    main?.style.setProperty("overflow", "hidden");

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      main?.style.setProperty("overflow", previousMainOverflow);
      if (dialog.open) {
        dialog.close();
      }
      triggerRef.current?.focus();
      revokePhotoUrls(photosRef.current);
      photosRef.current = [];
    };
  }, [open]);

  function clearErrors(...keys: ErrorKey[]) {
    setErrors((current) => {
      if (!keys.some((key) => current[key])) {
        return current;
      }
      const next = { ...current };
      for (const key of keys) {
        delete next[key];
      }
      return next;
    });
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function toggleChild(childId: string) {
    setWholeRoom(false);
    setSelectedChildIds((current) =>
      current.includes(childId)
        ? current.filter((id) => id !== childId)
        : [...current, childId],
    );
    clearErrors("audience");
  }

  function toggleWholeRoom() {
    setWholeRoom((current) => !current);
    setSelectedChildIds([]);
    clearErrors("audience");
  }

  function selectKind(nextKind: PostKind) {
    setKind(nextKind);
    clearErrors("kind");
  }

  async function handlePhotosChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (selectedFiles.length === 0) {
      return;
    }

    setUploadNotice(null);
    const result = await preparePostPhotos(
      selectedFiles,
      photosRef.current.length,
    );
    setPhotoError(result.error ?? null);
    setPhotoWarning(result.warning ?? null);
    if (result.photos.length > 0) {
      updatePhotos([...photosRef.current, ...result.photos]);
    }
  }

  function removePhoto(url: string) {
    const target = photosRef.current.find((photo) => photo.previewUrl === url);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    updatePhotos(
      photosRef.current.filter((photo) => photo.previewUrl !== url),
    );
    setPhotoWarning(null);
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") {
      return;
    }

    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) {
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === dialogRef.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function focusErrorField(field: "audience" | "kind" | "body" | "form") {
    if (field === "audience") {
      (firstAudienceChipRef.current ?? wholeRoomChipRef.current)?.focus();
    } else if (field === "kind") {
      firstKindChipRef.current?.focus();
    } else if (field === "body") {
      textareaRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const nextErrors = validateNewPost({
      audienceChildIds: selectedChildIds,
      wholeRoom,
      kind,
      body,
    });
    setErrors(nextErrors);

    if (nextErrors.audience) {
      focusErrorField("audience");
      return;
    }
    if (nextErrors.kind) {
      focusErrorField("kind");
      return;
    }
    if (nextErrors.body) {
      focusErrorField("body");
      return;
    }
    if (!kind) {
      return;
    }

    const formData = new FormData();
    formData.set("audienceChildIds", JSON.stringify(selectedChildIds));
    formData.set("wholeRoom", String(wholeRoom));
    formData.set("kind", kind);
    formData.set("body", body);
    formData.set(
      "photoDimensions",
      JSON.stringify(
        photosRef.current.map((photo) => ({
          width: photo.width,
          height: photo.height,
        })),
      ),
    );
    for (const photo of photosRef.current) {
      formData.append("photos", photo.file);
    }
    const chosenPhotoCount = photosRef.current.length;

    setSubmitting(true);
    try {
      const result = await createPost(formData);
      if (!result.ok) {
        const field = result.field ?? "form";
        setErrors({ [field]: result.error });
        focusErrorField(field);
        return;
      }

      if (result.skippedPhotos > 0) {
        const notice =
          chosenPhotoCount > result.skippedPhotos
            ? `No se pudieron subir ${result.skippedPhotos} fotos; la publicación se creó con las demás.`
            : "No se pudo subir ninguna foto; la publicación se creó sin imágenes.";
        resetForm();
        setUploadNotice(notice);
        return;
      }

      resetForm();
      onClose();
    } catch {
      setErrors({
        form: "No pudimos guardar la publicación. Intentá de nuevo.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-post-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onKeyDown={handleDialogKeyDown}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          handleClose();
        }
      }}
      className="app-dialog m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[580px] overflow-x-hidden overflow-y-auto rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] p-0 text-[#3F362E] shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)]"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer text-[15px] font-bold text-[#94887B]"
          >
            Cancelar
          </button>
          <div
            id="create-post-title"
            className="font-display text-[18px] font-semibold text-[#3F362E]"
          >
            Nueva publicación
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer text-[15px] font-extrabold text-[#D9583C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Publicar
          </button>
        </div>

        <div className="px-[26px] py-6">
          <div className="mb-[22px]">
            <div id="create-post-audience-label" className={labelClassName}>
              PARA
            </div>
            <div
              role="group"
              aria-labelledby="create-post-audience-label"
              aria-invalid={Boolean(errors.audience)}
              aria-describedby={
                errors.audience ? "create-post-audience-error" : undefined
              }
              className="flex flex-wrap gap-[9px]"
            >
            {childrenList.map((child, index) => {
              const isActive =
                !wholeRoom && selectedChildIds.includes(child.id);
              const firstName = child.name.split(/\s+/)[0] ?? child.name;

              return (
                <button
                  key={child.id}
                  ref={index === 0 ? firstAudienceChipRef : undefined}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => toggleChild(child.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-[999px] border-[1.5px] py-[6px] pr-[14px] pl-[6px] text-[14px] font-bold ${
                    isActive
                      ? activeAudienceChipClassName
                      : inactiveAudienceChipClassName
                  }`}
                >
                  <span
                    className={`flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full font-display text-[13px] font-semibold ${
                      childAvatarToneStyles[child.avatarTone]
                    }`}
                  >
                    {child.initial}
                  </span>
                  {firstName}
                </button>
              );
            })}
            <button
              ref={wholeRoomChipRef}
              type="button"
              aria-pressed={wholeRoom}
              onClick={toggleWholeRoom}
              className={`cursor-pointer rounded-[999px] border-[1.5px] px-4 py-[6px] text-[14px] font-bold ${
                wholeRoom
                  ? activeAudienceChipClassName
                  : inactiveAudienceChipClassName
              }`}
            >
              Toda la sala
            </button>
            </div>
            {errors.audience ? (
              <p id="create-post-audience-error" className={errorClassName}>
                {errors.audience}
              </p>
            ) : null}
          </div>

          <div className="mb-[22px]">
            <div id="create-post-kind-label" className={labelClassName}>
              TIPO
            </div>
            <div
              role="group"
              aria-labelledby="create-post-kind-label"
              aria-invalid={Boolean(errors.kind)}
              aria-describedby={
                errors.kind ? "create-post-kind-error" : undefined
              }
              className="flex flex-wrap gap-[9px]"
            >
            {POST_KIND_OPTIONS.map((option, index) => {
              const isActive = kind === option.kind;

              return (
                <button
                  key={option.kind}
                  ref={index === 0 ? firstKindChipRef : undefined}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => selectKind(option.kind)}
                  className={`cursor-pointer rounded-[999px] px-4 py-2 text-[13.5px] font-extrabold ${option.chipClassName} ${
                    isActive
                      ? "ring-2 ring-[#3F362E] ring-offset-2 ring-offset-[#FBF4EC]"
                      : ""
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
            </div>
            {errors.kind ? (
              <p id="create-post-kind-error" className={errorClassName}>
                {errors.kind}
              </p>
            ) : null}
          </div>

          <div className="mb-[22px]">
            <label htmlFor="create-post-body" className={labelClassName}>
              DESCRIPCIÓN
            </label>
            <textarea
              id="create-post-body"
              ref={textareaRef}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                clearErrors("body");
              }}
              placeholder="Contá cómo le fue hoy…"
              aria-invalid={Boolean(errors.body)}
              aria-describedby={
                errors.body ? "create-post-body-error" : undefined
              }
              className={`min-h-[120px] w-full resize-y rounded-[14px] border-[1.5px] bg-white px-4 py-[14px] text-[15px] leading-[1.5] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none ${
                errors.body
                  ? "border-accent focus:border-accent"
                  : "border-[#EADFD0]"
              }`}
            />
            {errors.body ? (
              <p id="create-post-body-error" className={errorClassName}>
                {errors.body}
              </p>
            ) : null}
          </div>

          <div className={labelClassName}>FOTOS</div>
          <div className="flex flex-wrap gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="Agregar fotos"
              onChange={handlePhotosChange}
              className="hidden"
            />

            {photos.length === 0 ? (
              <div className="flex h-24 w-24 items-center justify-center rounded-[14px] border border-[#ECE0D0] bg-[#F4ECE1] text-[#CBB89F]">
                <PhotoIcon width={26} height={26} />
              </div>
            ) : null}

            {photos.map((photo) => (
              <div
                key={photo.previewUrl}
                className="relative h-24 w-24 overflow-hidden rounded-[14px] border border-[#ECE0D0] bg-[#F4ECE1]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.previewUrl}
                  alt={photo.name}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  aria-label={`Quitar ${photo.name}`}
                  onClick={() => removePhoto(photo.previewUrl)}
                  className="absolute top-1 right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#3F362E]/75 text-white"
                >
                  <CloseIcon width={12} height={12} />
                </button>
              </div>
            ))}

            {photos.length < MAX_POST_PHOTOS ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-[6px] rounded-[14px] border-[1.5px] border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290]"
              >
                <PlusIcon
                  width={22}
                  height={22}
                  strokeWidth={2}
                  className="text-[#C5503A]"
                />
                <span className="text-[12px]">Agregar</span>
              </button>
            ) : null}
          </div>

          {photoError ? (
            <p role="alert" className={errorClassName}>
              {photoError}
            </p>
          ) : null}
          {photoWarning ? (
            <p className={errorClassName}>{photoWarning}</p>
          ) : null}
          {errors.form ? (
            <p role="alert" className={errorClassName}>
              {errors.form}
            </p>
          ) : null}
          {uploadNotice ? (
            <div
              role="status"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#EADFD0] bg-[#FFFDF9] px-4 py-3"
            >
              <p className="m-0 text-[13.5px] font-bold text-[#6E6359]">
                {uploadNotice}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="cursor-pointer text-[13.5px] font-extrabold text-[#D9583C]"
              >
                Cerrar
              </button>
            </div>
          ) : null}
        </div>
      </form>
    </dialog>
  );
}
