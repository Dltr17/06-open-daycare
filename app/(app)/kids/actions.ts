"use server";

import { cookies } from "next/headers";
import {
  getTodayIsoDate,
  normalizeAllergyTags,
  parseLocalDate,
} from "@/components/kids/childFormat";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { createClient } from "@/utils/supabase/server";

export interface NewChildInput {
  name: string;
  birthDate: string;
  roomId: string;
  allergies: string[];
  medicalNotes: string;
}

export type CreateChildResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALIDATION_MESSAGES = {
  name: "Ingresá el nombre completo.",
  birthDateRequired: "Ingresá la fecha de nacimiento.",
  birthDateInvalid: "Ingresá una fecha válida.",
  birthDateFuture: "La fecha de nacimiento no puede ser futura.",
  room: "Elegí una sala.",
  forbidden: "No tenés permisos para agregar niños.",
  generic: "No pudimos guardar el niño. Intentá de nuevo.",
} as const;

export async function createChild(
  input: NewChildInput,
): Promise<CreateChildResult> {
  const user = await requireAppUser();
  if (!isStaffRole(user.role)) {
    return { ok: false, error: VALIDATION_MESSAGES.forbidden };
  }

  const name =
    typeof input?.name === "string"
      ? input.name.trim().replace(/\s+/g, " ")
      : "";
  if (!name) {
    return { ok: false, error: VALIDATION_MESSAGES.name };
  }

  const birthDate =
    typeof input?.birthDate === "string" ? input.birthDate : "";
  if (!birthDate) {
    return { ok: false, error: VALIDATION_MESSAGES.birthDateRequired };
  }

  const parsedBirthDate = parseLocalDate(birthDate);
  if (!parsedBirthDate) {
    return { ok: false, error: VALIDATION_MESSAGES.birthDateInvalid };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsedBirthDate > today) {
    return { ok: false, error: VALIDATION_MESSAGES.birthDateFuture };
  }

  const roomId = typeof input?.roomId === "string" ? input.roomId : "";
  if (!UUID_PATTERN.test(roomId)) {
    return { ok: false, error: VALIDATION_MESSAGES.room };
  }

  const allergyInput = Array.isArray(input?.allergies)
    ? input.allergies.filter((tag): tag is string => typeof tag === "string")
    : [];
  const allergyTags = normalizeAllergyTags(allergyInput);
  const medicalNotes =
    typeof input?.medicalNotes === "string" ? input.medicalNotes.trim() : "";

  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data, error } = await supabase
      .from("childrens")
      .insert({
        room_id: roomId,
        full_name: name,
        birth_date: birthDate,
        enrolled_at: getTodayIsoDate(),
        allergy_tags: allergyTags,
        ...(medicalNotes ? { medical_notes: medicalNotes } : {}),
      })
      .select("id")
      .single();

    if (error) {
      const isRlsError =
        error.code === "42501" || /row-level security/i.test(error.message);
      return {
        ok: false,
        error: isRlsError
          ? VALIDATION_MESSAGES.forbidden
          : VALIDATION_MESSAGES.generic,
      };
    }

    if (!data?.id) {
      return { ok: false, error: VALIDATION_MESSAGES.generic };
    }

    return { ok: true, id: data.id as string };
  } catch {
    return { ok: false, error: VALIDATION_MESSAGES.generic };
  }
}
