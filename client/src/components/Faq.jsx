import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";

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
    "Requests are rate limited to keep the service available. If you reach a limit, wait a few minutes and try again.",
  ],
];

const Faq = () => (
  <>
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-16 px-4 py-24 sm:px-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12">
        <h2 id="faq-heading" className="text-3xl font-semibold tracking-tight lg:col-span-4">
          Questions
        </h2>
        <div className="border-t border-line lg:col-span-8">
          {questions.map(([question, answer]) => (
            <details key={question} className="group border-b border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-xl pb-4 text-sm leading-6 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>

    <section className="px-4 pb-24 sm:px-12">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 border-t border-line pt-12">
        <h2 className="text-2xl font-semibold tracking-tight">Start with one topic.</h2>
        <Link to="/ai" className="btn btn-primary h-12 px-6">
          Open Zenith AI
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  </>
);

export default Faq;
