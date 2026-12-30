const steps = [
  ["Start with a topic", "Pick a length, and if you like, an audience, tone and language. Ten title ideas come back.", "Topic", "How typography shapes reading speed"],
  ["Shape the draft", "The article appears as it is written. Edit the text or rewrite one section at a time. Drafts save themselves.", "Section", "Rewrite section"],
  ["Finish and share", "Add a generated cover, then keep it private, export it as Markdown or PDF, or publish it to the Community.", "Ready", "Publish post"],
];

const HowItWorks = () => (
  <section id="how" aria-labelledby="how-heading" className="scroll-mt-16 px-4 pb-24 sm:px-12 lg:pb-32">
    <div className="mx-auto max-w-6xl">
      <h2 id="how-heading" className="text-4xl font-semibold tracking-tight sm:text-6xl">
        From first note
        <br />
        <span className="text-muted">to final publish.</span>
      </h2>
      <ol className="mt-16 grid gap-12 lg:grid-cols-3 lg:gap-6">
        {steps.map(([title, text, label, sample], index) => (
          <li key={title} className="flex flex-col">
            <h3 className="flex items-center gap-3 text-lg font-semibold tracking-tight">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-solid font-mono text-sm text-white">
                {index + 1}
              </span>
              {title}
              <span aria-hidden="true" className="hidden h-px flex-1 bg-line lg:block" />
            </h3>
            <p className="mb-6 mt-4 text-sm leading-6 text-muted">{text}</p>
            <div aria-hidden="true" className="panel p-4 lg:mt-auto">
              <p className="meta">{label}</p>
              <p className="mt-2 text-sm font-medium">{sample}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default HowItWorks;
