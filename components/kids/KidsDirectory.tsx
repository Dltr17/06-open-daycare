"use client";

import { useState } from "react";
import { AddChildModal } from "./AddChildModal";
import { useChildren, type NewChildInput } from "./ChildrenProvider";
import { KidsHeader } from "./KidsHeader";
import { KidsSearch } from "./KidsSearch";

export function KidsDirectory() {
  const { addChild } = useChildren();
  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  function handleSave(input: NewChildInput) {
    addChild(input);
    setQuery("");
    setIsModalOpen(false);
  }

  return (
    <>
      <KidsHeader onAddClick={() => setIsModalOpen(true)} />
      <KidsSearch query={query} onQueryChange={setQuery} />
      <AddChildModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </>
  );
}
