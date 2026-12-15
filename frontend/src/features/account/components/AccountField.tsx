import type { InputHTMLAttributes } from "react";
import { Input } from "@/src/components/ui/Input";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function AccountField({ label, hint, ...input }: Props) {
  return (
    <label className="block text-sm font-bold text-primary">
      {label}
      {hint ? <span className="ml-1 font-normal text-secondary">({hint})</span> : null}
      <Input className="mt-1.5 font-normal" {...input} />
    </label>
  );
}
