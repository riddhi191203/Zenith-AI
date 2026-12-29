const steps = [
  ["Start with a topic", "Pick a length, and if you like, an audience, tone and language. Ten title ideas come back."],
  ["Shape the draft", "The article appears as it is written. Edit the text or rewrite one section at a time. Drafts save themselves."],
  ["Finish and share", "Add a generated cover, then keep it private, export it as Markdown or PDF, or publish it to the Community."],
];

const HowItWorks = () => (
  <section id="how" aria-labelledby="how-heading" className="scroll-mt-16 border-y border-line bg-surface px-4 py-24 sm:px-12">
    <div className="mx-auto max-w-6xl">
      <h2 id="how-heading" className="text-3xl font-semibold tracking-tight">
        How it works
      </h2>
      <ol className="mt-8 border-t border-line">
        {steps.map(([title, text], index) => (
          <li key={title} className="grid gap-2 border-b border-line py-6 lg:grid-cols-12 lg:gap-8">
            <h3 className="flex gap-4 text-base font-semibold lg:col-span-4">
              <span className="font-mono text-muted">0{index + 1}</span>
              {title}
            </h3>
            <p className="max-w-xl text-sm leading-6 text-muted lg:col-span-8">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default HowItWorks;
