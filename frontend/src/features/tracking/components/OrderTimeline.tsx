import type { OrderStep } from "../types/tracking.types";

export function OrderTimeline({ steps }: { steps: OrderStep[] }) {
  return (
    <ol className="space-y-5">
      {steps.map((step, index) => (
        <li key={step.status} className="flex gap-4">
          <div className="flex flex-col items-center">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${step.completed || step.current ? "bg-brand text-white" : "bg-surface text-secondary"}`}>{step.completed ? "✓" : index + 1}</span>
            {index < steps.length - 1 && <span className="mt-1 h-full min-h-6 w-px bg-border" />}
          </div>
          <div className="pb-2"><h2 className={`font-bold ${step.current ? "text-brand" : "text-primary"}`}>{step.title}</h2><p className="mt-1 text-sm leading-6 text-secondary">{step.description}</p></div>
        </li>
      ))}
    </ol>
  );
}
