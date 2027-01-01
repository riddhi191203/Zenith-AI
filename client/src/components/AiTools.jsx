import { createElement } from "react";
import { Link } from "react-router-dom";
import { AllToolsData } from "../assets/assets";
import { Answer, BrandSheet, Chain, Cutout, Deck, Images, Prompt, Resume, Social, Titles } from "./Screens";

// Content Studio leads the page in the hero. Each cell is as wide as its screen needs.
const tools = [
  ["/ai/generate-images", "Images from a description", "Nine styles, four shapes, and help improving your prompt.", Images, "lg:col-span-6"],
  ["/ai/documents", "Ask your documents", "Summaries, key points and answers that name their source.", Answer, "lg:col-span-3"],
  ["/ai/presentations", "Slides you can edit", "From a topic or a document to PowerPoint or PDF.", Deck, "lg:col-span-3"],
  ["/ai/prompt-lab", "Rough ideas, structured prompts", "Describe the goal in plain words, or shorten a prompt you have.", Prompt, "lg:col-span-4"],
  ["/ai/brand", "A brand kit to start from", "Names, taglines, colours, type and logo marks.", BrandSheet, "lg:col-span-2"],
  ["/ai/remove-background", "Clean cut-outs", "Compare before and after, then download a PNG.", Cutout, "lg:col-span-3"],
  ["/ai/workflows", "Steps that run in order", "Feed one result into the next and rerun any step.", Chain, "lg:col-span-3"],
  ["/ai/social", "Posts for each platform", "Drafts, campaigns and a calendar.", Social, "lg:col-span-2"],
  ["/ai/blog-titles", "Titles before the draft", "Five to fifteen ideas for one topic.", Titles, "lg:col-span-4"],
  ["/ai/review-resume", "Resume feedback", "An estimated ATS score, stronger bullet points and an optional job-description match.", Resume, "lg:col-span-6"],
];

const AiTools = () => (
  <section id="tools" aria-labelledby="tools-heading" className="scroll-mt-16 px-4 py-24 sm:px-12 lg:py-32">
    <div className="mx-auto max-w-6xl">
      <h2 id="tools-heading" className="max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-5xl">
        Each tool has its own kind of screen
      </h2>
      <p className="mt-4 max-w-xl text-base leading-7 text-muted">
        What you make in one can be opened, reused and organised from all the others. The screens below show example content.
      </p>
      <div className="mt-12 grid gap-4 lg:grid-cols-6">
        {tools.map(([to, title, text, screen, span]) => {
          const tool = AllToolsData.find((item) => item.path === to);
          return (
            <article key={to} className={`panel flex min-w-0 flex-col overflow-hidden rounded-2xl ${span}`}>
              <div className="flex items-start gap-3 p-5">
                <span aria-hidden="true" className={`tool-chip h-9 w-9 ${tool.color}`}>
                  {createElement(tool.Icon, { className: "h-4 w-4" })}
                </span>
                <div>
                  <h3 className="text-base font-semibold">
                    <Link to={to} className="hover:text-accent hover:underline">
                      {title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
                </div>
              </div>
              <div aria-hidden="true" inert className="max-h-96 flex-1 overflow-hidden border-t border-line">
                {createElement(screen)}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  </section>
);

export default AiTools;
