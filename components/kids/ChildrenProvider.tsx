"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { children as mockChildren, type Child, type RoomId } from "@/data/mock";
import {
  buildChildId,
  calculateAge,
  formatBirthDateLabel,
  formatJoinedLabel,
  nextAvatarTone,
  normalizeAllergyTags,
} from "./childFormat";

export interface NewChildInput {
  name: string;
  birthDate: string;
  roomId: RoomId;
  allergies: string[];
  medicalNotes: string;
}

interface ChildrenStore {
  children: Child[];
  addChild: (input: NewChildInput) => Child;
  getChild: (id: string) => Child | undefined;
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

  const value = useMemo(
    () => ({ children: items, addChild, getChild }),
    [items, addChild, getChild],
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
