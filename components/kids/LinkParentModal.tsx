"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { ParentRelation } from "@/data/mock";
import { createParentInvitation } from "@/app/(app)/kids/[id]/actions";
import { CloseIcon, InfoIcon, SendIcon } from "@/components/ui/icons";
import {
  generateInvitationCode,
  hasValidationErrors,
  validateParentInvitationForm,
  type ParentInvitationFormErrors,
} from "./parentFormat";

interface LinkParentModalProps {
  open: boolean;
  child: { id: string; name: string };
  onClose: () => void;
  onInvited: () => void;
}

type ModalErrors = ParentInvitationFormErrors & { form?: string };
type ErrorKey = keyof ModalErrors;

const relationOptions: ParentRelation[] = ["Mamá", "Papá", "Tutor/a"];

const labelClassName =
  "mb-2 block text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]";
const inputClassName =
  "w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[13px] text-[15px] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none";
const validInputClassName = "border-[#EADFD0]";
const invalidInputClassName = "border-accent focus:border-accent";
const errorClassName = "mt-1.5 text-[12.5px] font-bold text-accent";

export function LinkParentModal({
  open,
  child,
  onClose,
  onInvited,
}: LinkParentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const relationRef = useRef<HTMLButtonElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState<ParentRelation>("Mamá");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<ModalErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const childFirstName = child.name.split(/\s+/)[0] ?? child.name;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) {
      return;
    }

    setName("");
    setEmail("");
    setRelation("Mamá");
    setCode(generateInvitationCode());
    setErrors({});
    setSubmitting(false);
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

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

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

  function focusFirstError(nextErrors: ModalErrors) {
    if (nextErrors.name) {
      nameInputRef.current?.focus();
    } else if (nextErrors.email) {
      emailInputRef.current?.focus();
    } else if (nextErrors.relation) {
      relationRef.current?.focus();
    } else if (nextErrors.form) {
      submitButtonRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

      const nextErrors: ModalErrors = validateParentInvitationForm({
      name,
      email,
      relation,
    });
    setErrors(nextErrors);
    if (hasValidationErrors(nextErrors)) {
      focusFirstError(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = await createParentInvitation({
      childId: child.id,
      name,
      email,
      relation,
      code,
    });
    setSubmitting(false);

    if (result.ok) {
      onClose();
      onInvited();
      return;
    }

    const serverErrors: ModalErrors = {
      ...(result.field === "name" ? { name: result.error } : {}),
      ...(result.field === "email" ? { email: result.error } : {}),
      ...(!result.field || result.field === "form"
        ? { form: result.error }
        : {}),
    };
    setErrors(serverErrors);
    if (result.regenerateCode) {
      setCode(generateInvitationCode());
    }
    focusFirstError(serverErrors);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="link-parent-title"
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
      className="app-dialog m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] overflow-y-auto rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] p-0 text-[#3F362E] shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)]"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between border-b border-[#ECE0D0] px-[26px] py-5">
          <div>
            <div
              id="link-parent-title"
              className="font-display text-[18px] font-semibold text-[#3F362E]"
            >
              Vincular padre
            </div>
            <div className="text-[13px] text-[#A89A8B]">
              a {child.name}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Cerrar"
            className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[10px] bg-[#F0E6D8] text-[#94887B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CloseIcon strokeWidth={2.2} />
          </button>
        </div>

        <div className="px-[26px] py-[22px]">
          <div className="mb-5 flex gap-[11px] rounded-[14px] bg-[#E3ECFB] px-4 py-[13px]">
            <InfoIcon className="mt-px flex-none text-[#4E72C8]" />
            <span className="text-[13.5px] leading-[1.45] text-[#3F5694]">
              Le enviaremos un correo con un código para que active su cuenta.
              Solo verá el feed de {childFirstName}.
            </span>
          </div>

          <div className="mb-[18px]">
            <label htmlFor="parent-name" className={labelClassName}>
              NOMBRE DEL PADRE/MADRE
            </label>
            <input
              id="parent-name"
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearErrors("name", "form");
              }}
              placeholder="Ej. Diego Fernández"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "parent-name-error" : undefined}
              className={`${inputClassName} ${errors.name ? invalidInputClassName : validInputClassName}`}
            />
            {errors.name ? (
              <p id="parent-name-error" role="alert" className={errorClassName}>
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="parent-email" className={labelClassName}>
              EMAIL
            </label>
            <input
              id="parent-email"
              ref={emailInputRef}
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearErrors("email", "form");
              }}
              placeholder="correo@ejemplo.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "parent-email-error" : undefined}
              className={`${inputClassName} ${errors.email ? invalidInputClassName : validInputClassName}`}
            />
            {errors.email ? (
              <p id="parent-email-error" role="alert" className={errorClassName}>
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="mb-5">
            <div
              id="parent-relation-label"
              className="mb-[10px] text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]"
            >
              PARENTESCO
            </div>
            <div
              role="radiogroup"
              aria-labelledby="parent-relation-label"
              aria-describedby={
                errors.relation ? "parent-relation-error" : undefined
              }
              className="flex flex-wrap gap-[9px]"
            >
              {relationOptions.map((option, index) => {
                const isActive = relation === option;

                return (
                  <button
                    key={option}
                    ref={index === 0 ? relationRef : undefined}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => {
                      setRelation(option);
                      clearErrors("relation", "form");
                    }}
                    className={`min-w-[88px] flex-1 cursor-pointer rounded-[999px] border-[1.5px] p-[11px] text-[14px] font-extrabold ${
                      isActive
                        ? "border-[#9FB8EC] bg-[#CCD8F4] text-[#4E72C8]"
                        : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {errors.relation ? (
              <p
                id="parent-relation-error"
                role="alert"
                className={errorClassName}
              >
                {errors.relation}
              </p>
            ) : null}
          </div>

          <div className="mb-5 rounded-[16px] border-[1.5px] border-dashed border-[#E6D08A] bg-[#FBF1D6] p-[18px] text-center">
            <div className="mb-2 text-[12px] font-extrabold tracking-[0.7px] text-[#A88526]">
              CÓDIGO DE INVITACIÓN
            </div>
            <div className="font-display text-[34px] font-semibold tracking-[7px] text-[#8A7234]">
              {code}
            </div>
            <div className="mt-[6px] text-[13px] text-[#A88526]">
              Vence en 7 días
            </div>
          </div>

          {errors.form ? (
            <p
              id="parent-invitation-error"
              role="alert"
              className="mb-3 text-[12.5px] font-bold text-accent"
            >
              {errors.form}
            </p>
          ) : null}

          <button
            ref={submitButtonRef}
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-[9px] rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-[14px] text-[15.5px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <SendIcon />
            {submitting ? "Enviando…" : "Enviar invitación"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
