"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  children as mockChildren,
  type Child,
  type LinkedParent,
  type ParentRelation,
  type RoomId,
} from "@/data/mock";
import {
  buildChildId,
  calculateAge,
  formatBirthDateLabel,
  formatJoinedLabel,
  nextAvatarTone,
  normalizeAllergyTags,
} from "./childFormat";
import {
  buildInvitedParent,
  hasValidationErrors,
  parentErrorMessages,
  validateParentInvitation,
} from "./parentFormat";

export interface NewChildInput {
  name: string;
  birthDate: string;
  roomId: RoomId;
  allergies: string[];
  medicalNotes: string;
}

export interface NewParentInvitation {
  childId: string;
  name: string;
  email: string;
  relation: ParentRelation;
}

interface ChildrenStore {
  children: Child[];
  addChild: (input: NewChildInput) => Child;
  getChild: (id: string) => Child | undefined;
  inviteParent: (input: NewParentInvitation) => LinkedParent;
}

const ChildrenContext = createContext<ChildrenStore | null>(null);

function buildChild(input: NewChildInput, existingChildren: Child[]): Child {
  const name = input.name.trim().replace(/\s+/g, " ");
  const medicalNotes = input.medicalNotes.trim();

  return {
    id: buildChildId(name, existingChildren),
    roomId: input.roomId,
    name,
    initial: name.charAt(0).toLocaleUpperCase("es"),
    age: calculateAge(input.birthDate),
    avatarTone: nextAvatarTone(existingChildren),
    allergies: normalizeAllergyTags(input.allergies),
    birthDateLabel: formatBirthDateLabel(input.birthDate),
    joinedLabel: formatJoinedLabel(),
    ...(medicalNotes ? { medicalNotes } : {}),
    parents: [],
  };
}

export function ChildrenProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Child[]>(mockChildren);

  const addChild = useCallback(
    (input: NewChildInput) => {
      const created = buildChild(input, items);
      setItems((current) => [...current, created]);
      return created;
    },
    [items],
  );

  const getChild = useCallback(
    (id: string) => items.find((child) => child.id === id),
    [items],
  );

  const inviteParent = useCallback(
    (input: NewParentInvitation) => {
      const child = items.find((item) => item.id === input.childId);
      if (!child) {
        throw new Error("Child not found");
      }

      const errors = validateParentInvitation(child, {
        name: input.name,
        email: input.email,
      });
      if (hasValidationErrors(errors)) {
        throw new Error(
          errors.name ??
            errors.email ??
            errors.form ??
            parentErrorMessages.nameRequired,
        );
      }

      const existingParents = items.flatMap((item) => item.parents);
      const invitedParent = buildInvitedParent(child, existingParents, {
        name: input.name,
        email: input.email,
        relation: input.relation,
      });

      setItems((current) =>
        current.map((item) =>
          item.id === child.id
            ? { ...item, parents: [...item.parents, invitedParent] }
            : item,
        ),
      );

      return invitedParent;
    },
    [items],
  );

  const value = useMemo(
    () => ({ children: items, addChild, getChild, inviteParent }),
    [items, addChild, getChild, inviteParent],
  );

  return (
    <ChildrenContext.Provider value={value}>{children}</ChildrenContext.Provider>
  );
}

export function useChildren(): ChildrenStore {
  const store = useContext(ChildrenContext);
  if (!store) {
    throw new Error("useChildren must be used within ChildrenProvider");
  }
  return store;
}
