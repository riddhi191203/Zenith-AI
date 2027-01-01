import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

const questions = [
  [
    "Who can see what I make?",
    "Only you, until you publish it to the Community. Images and cut-outs are stored at hard-to-guess links, so anyone you give a link to can open it.",
  ],
  [
    "What happens to my resume?",
    "The PDF is read and not stored. Its text is sent to our AI provider to write the report, and the report is saved to your history, where you can delete it.",
  ],
  [
    "Which files can I upload?",
    "JPG, PNG or WEBP images up to 10MB for background removal, and PDF resumes up to 5MB.",
  ],
  [
    "Can I take my work elsewhere?",
    "Yes. Articles export as Markdown or PDF, images and cut-outs download as files, and titles copy to the clipboard.",
  ],
  [
    "Is the resume score an official ATS score?",
    "No. It is an AI estimate to help you improve. Employers' systems differ, and no score guarantees a result.",
  ],
  [
    "Are there limits?",
    "Yes. Each account has a daily number of free AI text requests, and requests close together are rate limited. The message you see says when to try again.",
  ],
];

const Faq = () => (
  <>
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-16 px-4 pb-24 sm:px-12 lg:pb-32">
      <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="faq-heading" className="font-display text-3xl font-semibold tracking-tight">
            Questions
          </h2>
          <p className="mt-4 max-w-sm text-base leading-7 text-muted">How Zenith AI handles your work and files.</p>
        </div>
        <div className="panel px-6 lg:col-span-8">
          {questions.map(([question, answer]) => (
            <details key={question} className="group border-b border-line last:border-0">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-base font-medium [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-xl pb-4 text-sm leading-6 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>

    <section aria-labelledby="start-heading" className="px-4 pb-24 sm:px-12">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 rounded-2xl bg-accent-soft px-6 py-10 sm:px-10">
        <h2 id="start-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Start with one topic.
        </h2>
        <Link to="/ai" className="btn btn-primary h-12 px-6">
          Start creating
        </Link>
      </div>
    </section>
  </>
);

export default Faq;
