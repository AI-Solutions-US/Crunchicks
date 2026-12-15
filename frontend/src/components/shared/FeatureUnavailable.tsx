import Link from "next/link";

type FeatureUnavailableProps = {
  title: string;
  description: string;
};

/**
 * Shown in API mode for features that have no backend yet, instead of demo
 * content that visitors could mistake for real data.
 */
export function FeatureUnavailable({ title, description }: FeatureUnavailableProps) {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-2xl font-bold text-primary">{title}</h1>
      <p className="text-sm leading-6 text-secondary">{description}</p>
      <Link
        href="/menu"
        className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark"
      >
        View the menu
      </Link>
    </div>
  );
}
