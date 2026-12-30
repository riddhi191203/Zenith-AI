import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Cutout, Images, Prompt, Resume, Titles } from "./Screens";

// Content Studio leads the page in the hero; the other five alternate sides here.
const tools = [
  ["/ai/generate-images", "Cover images from a description", "Describe the subject, pick one of nine styles and one of four shapes. Improve the prompt before you generate.", "Open Image generator", Images],
  ["/ai/remove-background", "Clean cut-outs from any photo", "Drop in a photo, compare before and after, and download a transparent PNG.", "Open Background remover", Cutout],
  ["/ai/review-resume", "Clear feedback on your resume", "An estimated ATS score, stronger bullet points and an optional job-description match.", "Open Resume review", Resume],
  ["/ai/prompt-lab", "Rough ideas into structured prompts", "Name the AI tool, describe your goal in plain words, then copy or download the prompt. Or shorten one you have.", "Open Prompt Lab", Prompt],
  ["/ai/blog-titles", "Titles before you commit to a draft", "Five to fifteen ideas for one topic. Edit, replace or favourite any of them, then send one to the studio.", "Open Blog titles", Titles],
];

const AiTools = () => (
  <section id="tools" aria-labelledby="tools-heading" className="scroll-mt-16 px-4 py-24 sm:px-12 lg:py-32">
    <div className="mx-auto max-w-6xl">
      <h2 id="tools-heading" className="text-4xl font-semibold tracking-tight sm:text-6xl">
        Six focused tools.
        <br />
        <span className="text-muted">One workspace.</span>
      </h2>
      <div className="mt-16 space-y-24">
        {tools.map(([to, title, text, action, screen], index) => (
          <article key={to} className="grid items-center gap-8 lg:grid-cols-12">
            <div className={`lg:col-span-4 ${index % 2 ? "lg:order-2" : ""}`}>
              <h3 className="text-3xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-4 max-w-md text-base leading-7 text-muted">{text}</p>
              <Link to={to} className="btn btn-secondary mt-6">
                {action}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div aria-hidden="true" className="panel min-w-0 overflow-hidden lg:col-span-8">
              {createElement(screen)}
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default AiTools;
