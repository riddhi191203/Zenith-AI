import { Check, Copy, Download, Printer } from "lucide-react";
import camera from "../assets/sample_camera.webp";
import cutout from "../assets/sample_camera_cutout.webp";
import still from "../assets/sample_still.webp";

// Example screens of each tool, with sample content. Nothing here calls the API.

const Label = ({ children }) => <p className="meta">{children}</p>;

const titles = ["Seven habits for a better workday", "Working from home without burning out", "The quiet routine that protects focus"];

export const StudioArticle = ({ className = "" }) => (
      <div className={`min-w-0 p-4 sm:p-8 ${className}`}>
        <div className="flex items-center gap-4 text-muted">
          <span className="meta mr-auto">Draft saved</span>
          <Copy className="h-4 w-4" />
          <Download className="h-4 w-4" />
          <Printer className="h-4 w-4" />
        </div>
        <p className="mt-6 text-2xl font-semibold leading-tight tracking-tight">{titles[0]}</p>
        <p className="mt-6 text-base font-semibold">Start at the same time</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          A fixed start gives the day an edge. Without a commute, that edge has to be made on purpose.
        </p>
        <p className="mt-4 text-base font-semibold">Give work a place</p>
        <p className="mt-2 text-sm leading-6 text-muted">One chair and one desk are enough to tell you when you are at work.</p>
        <p className="mt-4 text-base font-semibold">End on purpose</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Choose a closing task, such as writing tomorrow’s first step. It tells you the day is done, and makes the next one easier to begin.
        </p>
        <span className="btn btn-secondary mt-6">Rewrite a section</span>
      </div>
);

export const Studio = ({ articleClass = "" }) => {
  return (
    <div className="grid h-full md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <div className="space-y-6 border-b border-line p-4 sm:p-6 md:border-b-0 md:border-r">
        <div className="space-y-2">
          <Label>Topic</Label>
          <p className="field">Remote work habits</p>
        </div>
        <div className="space-y-2">
          <Label>Title ideas</Label>
          <ul className="space-y-1">
            {titles.map((title, index) => (
              <li key={title} className={`flex gap-2 rounded-lg px-3 py-2 text-sm ${index ? "text-muted" : "bg-accent-soft font-medium"}`}>
                <Check className={`mt-0.5 h-4 w-4 shrink-0 text-accent ${index ? "invisible" : ""}`} />
                {title}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <StudioArticle className={articleClass} />
    </div>
  );
};

export const Titles = () => (
  <div className="p-4 sm:p-8">
    <Label>Topic</Label>
    <p className="field mt-2 max-w-md">Growing herbs on a balcony</p>
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {[
        "A balcony herb garden, one pot at a time",
        "Which herbs forgive a beginner?",
        "Fresh basil without a backyard",
        "What your balcony’s light can actually grow",
        "Stop drowning your rosemary",
      ].map((title) => (
        <li key={title} className="flex items-center justify-between gap-4 py-3 text-sm sm:text-base">
          {title}
          <Copy className="h-4 w-4 shrink-0 text-muted" />
        </li>
      ))}
    </ul>
  </div>
);

export const Images = () => (
  <div className="grid h-full md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
    <div className="space-y-6 p-4 sm:p-6">
      <div className="space-y-2">
        <Label>Description</Label>
        <p className="field">Porcelain vessels and a linen notebook on a pale stone table, soft daylight</p>
      </div>
      <dl className="divide-y divide-line border-y border-line text-sm">
        {[["Style", "Realistic"], ["Shape", "16:9"]].map(([term, value]) => (
          <div key={term} className="flex justify-between py-3">
            <dt className="text-muted">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
    <div className="flex items-center justify-center p-4 sm:p-6">
      <img src={still} alt="" width="1000" height="558" className="w-full rounded-xl object-cover" />
    </div>
  </div>
);

export const Cutout = () => (
  <div className="grid h-full content-center gap-4 p-4 sm:grid-cols-2 sm:p-8">
    {[["Before", camera, ""], ["After, transparent PNG", cutout, "checker"]].map(([label, src, backdrop]) => (
      <div key={label} className="space-y-2">
        <Label>{label}</Label>
        <img src={src} alt="" width="800" height="597" className={`aspect-[4/3] w-full rounded-xl object-cover ${backdrop}`} />
      </div>
    ))}
  </div>
);

export const Resume = () => (
  <div className="grid h-full md:grid-cols-2">
    <div className="border-b border-line p-4 sm:p-8 md:border-b-0 md:border-r">
      <p className="text-base font-semibold">What to fix first</p>
      <ul className="mt-4 divide-y divide-line border-y border-line text-sm leading-6">
        {[
          "Lead each bullet with what you did, not what you were responsible for.",
          "Add the tools named in the job description that you have really used.",
          "Move your strongest project above your coursework.",
        ].map((fix) => (
          <li key={fix} className="py-3">{fix}</li>
        ))}
      </ul>
    </div>
    <div className="p-4 sm:p-8">
      <p className="text-base font-semibold">A stronger bullet point</p>
      <Label>Before</Label>
      <p className="mt-1 text-sm leading-6 text-muted line-through">Responsible for the college website.</p>
      <div className="mt-4 rounded-lg bg-accent-soft p-4">
        <Label>After</Label>
        <p className="mt-1 text-sm font-medium leading-6">
          Rebuilt the college website in React, cutting page load time by [number] seconds.
        </p>
      </div>
    </div>
  </div>
);

export const Prompt = () => (
  <div className="grid h-full md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
    <div className="space-y-2 border-b border-line p-4 sm:p-6 md:border-b-0 md:border-r">
      <Label>Your idea, in simple words</Label>
      <p className="field">A three day trip plan for Goa on a small budget</p>
    </div>
    <div className="space-y-4 p-4 text-sm leading-6 sm:p-8">
      <p><span className="font-semibold">Task:</span> Plan three days in Goa that stay within [total budget], with a day by day schedule I can follow.</p>
      <p><span className="font-semibold">Context:</span> I am travelling from [starting city] and want beaches, local food and a few free sights.</p>
      <div>
        <p className="font-semibold">Requirements:</p>
        <ul className="list-disc pl-5 text-muted">
          <li>Split each day into morning, afternoon and evening.</li>
          <li>Give an estimated cost for every stop and a daily total.</li>
          <li>Suggest cheap places to stay near the beach.</li>
          <li>Warn me about common tourist traps.</li>
        </ul>
      </div>
      <p><span className="font-semibold">Output:</span> A short budget summary, then one section per day.</p>
    </div>
  </div>
);

export const Social = () => (
  <ul className="space-y-3 p-4">
    {["Small habits save water. Fix one dripping tap this week.", "A bucket in the shower catches enough for your plants."].map((post) => (
      <li key={post} className="rounded-lg border border-line p-4">
        <p className="text-sm leading-6">{post}</p>
        <p className="meta mt-2">#savewater #home</p>
      </li>
    ))}
  </ul>
);

export const Deck = () => (
  <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 p-4 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
    <div className="space-y-2">
      {["Saving water", "Start with leaks", "Catch the rain"].map((name, index) => (
        <p key={name} className={`flex aspect-video items-center justify-center rounded-md border px-1 text-center text-[9px] leading-3 ${index ? "border-line text-muted" : "border-accent"}`}>
          {name}
        </p>
      ))}
    </div>
    <div className="flex aspect-video flex-col items-center justify-center self-start rounded-lg border border-line p-4 text-center">
      <p className="font-display text-xl font-semibold tracking-tight">Saving water</p>
      <p className="mt-1 text-xs text-muted">Five changes that cost nothing</p>
    </div>
  </div>
);

export const BrandSheet = () => (
  <div className="p-4 sm:p-6">
    <p className="font-display text-3xl font-semibold tracking-tight">Rainkeep</p>
    <p className="text-sm text-muted">Every drop counts</p>
    <div className="mt-4 grid grid-cols-4 overflow-hidden rounded-lg">
      {["#14532d", "#15803d", "#86efac", "#f0fdf4"].map((color) => (
        <span key={color} className="h-16" style={{ background: color }} />
      ))}
    </div>
    <p className="mt-4 font-display text-2xl">Aa Bb Cc 123</p>
  </div>
);

export const Answer = () => (
  <div className="space-y-3 p-4 text-sm leading-6 sm:p-6">
    <p className="meta">garden-water-plan.docx</p>
    <p className="ml-auto w-fit rounded-lg bg-accent-soft px-3 py-2">When is the tap due to be fixed?</p>
    <div className="rounded-lg border border-line px-3 py-2">
      <p>By Friday. The plan says the tap by the shed leaks and gives Friday as the deadline.</p>
      <p className="meta mt-1">Source: part 1</p>
    </div>
  </div>
);

export const Chain = () => (
  <ol className="p-4 sm:p-6">
    {[["Article", "Done"], ["Blog titles", "Done"], ["Social captions", "Ready to run"]].map(([name, state], index) => (
      <li key={name} className="relative flex items-center gap-3 pb-5 last:pb-0">
        {index < 2 && <span className="absolute bottom-0 left-[13px] top-7 w-px bg-line" />}
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs ${index < 2 ? "border-accent bg-accent-soft text-accent" : "border-control text-muted"}`}>
          {index < 2 ? <Check className="h-3.5 w-3.5" /> : index + 1}
        </span>
        <span className="text-sm font-medium">{name}</span>
        <span className="meta ml-auto">{state}</span>
      </li>
    ))}
  </ol>
);
