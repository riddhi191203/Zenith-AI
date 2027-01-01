// A document's analysis and saved answers as one Markdown file.
const cite = (ref) => (ref ? ` (${ref})` : "");
const section = (title, lines) => (lines.length ? `## ${title}\n\n${lines.join("\n")}` : "");

const answerText = ({ question, answer, other }) => {
  const body = answer.similarities
    ? [...answer.similarities.map((item) => `- Same: ${item}`), ...answer.differences.map((item) => `- Different: ${item}`)].join("\n")
    : answer.found
      ? `${answer.answer}${answer.sources.length ? `\n\nFrom: ${answer.sources.map((source) => source.ref).join(", ")}` : ""}`
      : "The document doesn't cover this.";
  return `### ${other ? `Compared with ${other}` : question}\n\n${body}`;
};

export const toMarkdown = (name, analysis, answers) =>
  [
    `# ${name}`,
    analysis ? `## Summary\n\n${analysis.summary}` : "",
    section("Key points", (analysis?.keyPoints || []).map((item) => `- ${item.text}${cite(item.ref)}`)),
    section("Action items", (analysis?.actions || []).map((item) => `- [ ] ${item.text}${cite(item.ref)}`)),
    answers.length ? `## Questions\n\n${answers.map(answerText).join("\n\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
