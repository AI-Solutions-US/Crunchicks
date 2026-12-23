"use client";

import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { setUpStudio } from "../services/foodStudioService";
import type { StudioSetup } from "../types/foodStudio.types";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

/** Fills the library from the drawings customers see now. */
export function StudioSetupCard({ setup }: { setup: StudioSetup }) {
  const { busy, message, save } = useSave();
  const missing = [
    [setup.ingredients.length, "ingredient", "ingredients"],
    [setup.recipes.length, "product", "products"],
    [setup.links.length, "choice", "choices"],
  ] as const;
  const text = missing.filter(([count]) => count > 0).map(([count, one, many]) => `${count} ${count === 1 ? one : many}`);
  if (text.length === 0) return message ? <SaveMessage message={message} /> : null;

  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold text-primary">Start from today’s pictures</h2>
      <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
        The drawings on the site show {new Intl.ListFormat("en").format(text)} the studio does not know yet. Adding them
        changes nothing for customers, and nothing you saved here before.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={busy}
          onClick={() => void save(async () => {
            await setUpStudio(setup);
            return "Added. Now give the ingredients their photos.";
          })}
        >
          {busy ? "Adding…" : "Add them"}
        </Button>
        <SaveMessage message={message} />
      </div>
    </Card>
  );
}
