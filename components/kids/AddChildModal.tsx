"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ChevronDownIcon, CloseIcon } from "@/components/ui/icons";
import type {
  CreateChildResult,
  NewChildInput,
} from "@/app/(app)/kids/actions";
import { getTodayIsoDate, normalizeAllergyTags, parseLocalDate } from "./childFormat";
import type { KidsRoom } from "./childMapper";

const GENERIC_SAVE_ERROR = "No pudimos guardar el niño. Intentá de nuevo.";

interface AddChildModalProps {
  open: boolean;
  rooms: KidsRoom[];
  onClose: () => void;
  onSave: (input: NewChildInput) => Promise<CreateChildResult>;
}

type FieldName = "name" | "birthDate" | "roomId";
type FieldErrors = Partial<Record<FieldName, string>>;

const inputClassName =
  "w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[13px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:outline-none";
const validFocusClassName = "focus:border-[#F2A78E]";
const invalidInputClassName = "border-accent focus:border-accent";
const labelClassName =
  "mb-2 block text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]";
const errorClassName = "mt-1.5 text-[12.5px] font-bold text-accent";

export function AddChildModal({
  open,
  rooms,
  onClose,
  onSave,
}: AddChildModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const birthDateInputRef = useRef<HTMLInputElement>(null);
  const roomSelectRef = useRef<HTMLSelectElement>(null);

  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [roomId, setRoomId] = useState("");
  const [allergyTags, setAllergyTags] = useState<string[]>([]);
  const [allergyDraft, setAllergyDraft] = useState("");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function resetForm() {
    setName("");
    setBirthDate("");
    setRoomId("");
    setAllergyTags([]);
    setAllergyDraft("");
    setMedicalNotes("");
    setErrors({});
    setFormError(null);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) {
      return;
    }

    resetForm();
    setIsSaving(false);
    birthDateInputRef.current?.setAttribute("max", getTodayIsoDate());
    triggerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog.open) {
      dialog.showModal();
    }
    nameInputRef.current?.focus();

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
    };
  }, [open]);

  function clearError(field: FieldName) {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function commitAllergies(raw: string) {
    const tags = normalizeAllergyTags(raw);
    if (tags.length > 0) {
      setAllergyTags((current) => normalizeAllergyTags([...current, ...tags]));
    }
  }

  function handleAllergyChange(value: string) {
    if (value.includes(",")) {
      const parts = value.split(",");
      const draft = parts.pop() ?? "";
      commitAllergies(parts.join(","));
      setAllergyDraft(draft);
      return;
    }
    setAllergyDraft(value);
  }

  function handleAllergyKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitAllergies(allergyDraft);
      setAllergyDraft("");
    } else if (event.key === "Backspace" && allergyDraft === "") {
      setAllergyTags((current) => current.slice(0, -1));
    }
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") {
      return;
    }

    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

  function handleClose() {
    if (isSaving) {
      return;
    }
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parsedBirthDate = parseLocalDate(birthDate);
    const finalAllergies = normalizeAllergyTags([...allergyTags, allergyDraft]);
    const nextErrors: FieldErrors = {};

    if (!name.trim()) {
      nextErrors.name = "Ingresá el nombre completo.";
    }
    if (!birthDate) {
      nextErrors.birthDate = "Ingresá la fecha de nacimiento.";
    } else if (!parsedBirthDate) {
      nextErrors.birthDate = "Ingresá una fecha válida.";
    } else if (parsedBirthDate > today) {
      nextErrors.birthDate = "La fecha de nacimiento no puede ser futura.";
    }
    if (!roomId) {
      nextErrors.roomId = "Elegí una sala.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.name) {
        nameInputRef.current?.focus();
      } else if (nextErrors.birthDate) {
        birthDateInputRef.current?.focus();
      } else {
        roomSelectRef.current?.focus();
      }
      return;
    }

    setAllergyTags(finalAllergies);
    setAllergyDraft("");
    setFormError(null);
    setIsSaving(true);

    try {
      const result = await onSave({
        name,
        birthDate,
        roomId,
        allergies: finalAllergies,
        medicalNotes,
      });

      if (result.ok) {
        resetForm();
      } else {
        setFormError(result.error);
      }
    } catch {
      setFormError(GENERIC_SAVE_ERROR);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-child-title"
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
      className="app-dialog m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[520px] overflow-y-auto rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] p-0 shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)]"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="cursor-pointer text-[15px] font-bold text-[#94887B] hover:text-ink disabled:cursor-wait disabled:opacity-60"
          >
            Cancelar
          </button>
          <span
            id="add-child-title"
            className="font-display text-[18px] font-semibold text-ink"
          >
            Agregar niño
          </span>
          <button
            type="submit"
            disabled={isSaving}
            aria-busy={isSaving}
            className="cursor-pointer text-[15px] font-extrabold text-accent hover:text-coral-deep disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? "Guardando…" : "Guardar"}
          </button>
        </div>

        <div className="px-[26px] py-6">
          {formError ? (
            <p
              role="alert"
              className="m-0 mb-[18px] rounded-[12px] border border-[#F2A78E] bg-[#FBDAD6] px-4 py-3 text-[13.5px] font-bold text-[#C5413A]"
            >
              {formError}
            </p>
          ) : null}
          <div className="mb-[18px]">
            <label htmlFor="child-name" className={labelClassName}>
              NOMBRE COMPLETO
            </label>
            <input
              id="child-name"
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError("name");
              }}
              placeholder="Ej. Martina López"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "child-name-error" : undefined}
              className={`${inputClassName} ${errors.name ? invalidInputClassName : validFocusClassName}`}
            />
            {errors.name ? (
              <p id="child-name-error" className={errorClassName}>
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="mb-[18px] flex flex-col gap-[14px] sm:flex-row">
            <div className="min-w-0 flex-1">
              <label htmlFor="child-birth-date" className={labelClassName}>
                FECHA DE NACIMIENTO
              </label>
              <input
                id="child-birth-date"
                ref={birthDateInputRef}
                type="date"
                value={birthDate}
                onChange={(event) => {
                  setBirthDate(event.target.value);
                  clearError("birthDate");
                }}
                aria-invalid={Boolean(errors.birthDate)}
                aria-describedby={
                  errors.birthDate ? "child-birth-date-error" : undefined
                }
                className={`${inputClassName} ${errors.birthDate ? invalidInputClassName : validFocusClassName}`}
              />
              {errors.birthDate ? (
                <p id="child-birth-date-error" className={errorClassName}>
                  {errors.birthDate}
                </p>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <label htmlFor="child-room" className={labelClassName}>
                SALA
              </label>
              <div className="relative">
                <select
                  id="child-room"
                  ref={roomSelectRef}
                  value={roomId}
                  onChange={(event) => {
                    setRoomId(event.target.value);
                    clearError("roomId");
                  }}
                  aria-invalid={Boolean(errors.roomId)}
                  aria-describedby={
                    errors.roomId ? "child-room-error" : undefined
                  }
                  className={`${inputClassName} appearance-none pr-10 font-bold ${roomId ? "text-ink" : "text-[#B6A99B]"} ${errors.roomId ? invalidInputClassName : validFocusClassName}`}
                >
                  <option value="">Elegí una sala</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id} className="text-ink">
                      {room.shortName}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#B0A290]" />
              </div>
              {errors.roomId ? (
                <p id="child-room-error" className={errorClassName}>
                  {errors.roomId}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mb-[18px]">
            <label htmlFor="child-allergies" className={labelClassName}>
              ALERGIAS (ETIQUETAS)
            </label>
            <div className="flex min-h-[49px] flex-wrap items-center gap-1.5 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-3 py-2 focus-within:border-[#F2A78E]">
              {allergyTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FBD8CC] px-2.5 py-1 text-[11px] font-extrabold text-[#D9684A]"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() =>
                      setAllergyTags((current) =>
                        current.filter((item) => item !== tag),
                      )
                    }
                    aria-label={`Quitar alergia ${tag}`}
                    className="cursor-pointer text-[#D9684A] hover:text-ink"
                  >
                    <CloseIcon width={12} height={12} />
                  </button>
                </span>
              ))}
              <input
                id="child-allergies"
                type="text"
                value={allergyDraft}
                onChange={(event) => handleAllergyChange(event.target.value)}
                onKeyDown={handleAllergyKeyDown}
                onBlur={() => {
                  commitAllergies(allergyDraft);
                  setAllergyDraft("");
                }}
                placeholder={allergyTags.length === 0 ? "Ej. Maní, Lactosa" : ""}
                className="min-w-[120px] flex-1 border-none bg-transparent py-1 text-[15px] text-ink placeholder:text-[#B6A99B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="child-medical-notes" className={labelClassName}>
              NOTAS MÉDICAS
            </label>
            <textarea
              id="child-medical-notes"
              value={medicalNotes}
              onChange={(event) => setMedicalNotes(event.target.value)}
              placeholder="Indicaciones, medicación, contactos…"
              className={`${inputClassName} min-h-[90px] resize-y leading-[1.5]`}
            />
          </div>
        </div>
      </form>
    </dialog>
  );
}
