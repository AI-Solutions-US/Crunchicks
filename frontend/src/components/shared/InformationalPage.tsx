import { Card } from "@/src/components/ui/Card";

export type InformationSection = {
  title: string;
  body: string;
};

type InformationalPageProps = {
  eyebrow?: string;
  title: string;
  introduction: string;
  sections: InformationSection[];
};

export function InformationalPage({
  eyebrow = "Crunchicks",
  title,
  introduction,
  sections,
}: InformationalPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-4xl font-bold text-primary">{title}</h1>
        <p className="mt-4 text-base leading-7 text-secondary">{introduction}</p>
      </header>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title} className="p-6">
            <h2 className="text-xl font-bold text-primary">{section.title}</h2>
            <p className="mt-3 text-sm leading-7 text-secondary">{section.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

