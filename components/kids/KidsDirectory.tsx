"use client";
/* eslint-disable react/no-children-prop -- data prop name fixed by SPEC 12 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Child } from "@/data/mock";
import {
  createChild,
  type CreateChildResult,
  type NewChildInput,
} from "@/app/(app)/kids/actions";
import { AddChildModal } from "./AddChildModal";
import type { KidsRoom } from "./childMapper";
import { KidsHeader } from "./KidsHeader";
import { KidsSearch } from "./KidsSearch";

interface KidsDirectoryProps {
  rooms: KidsRoom[];
  children: Child[];
  canManage: boolean;
}

export function KidsDirectory({
  rooms,
  children,
  canManage,
}: KidsDirectoryProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  async function handleSave(input: NewChildInput): Promise<CreateChildResult> {
    const result = await createChild(input);
    if (!result.ok) {
      return result;
    }

    setQuery("");
    setIsModalOpen(false);
    router.refresh();
    return result;
  }

  return (
    <>
      <KidsHeader
        canManage={canManage}
        onAddClick={() => setIsModalOpen(true)}
      />
      <KidsSearch
        rooms={rooms}
        children={children}
        query={query}
        onQueryChange={setQuery}
      />
      {canManage ? (
        <AddChildModal
          open={isModalOpen}
          rooms={rooms}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      ) : null}
    </>
  );
}
