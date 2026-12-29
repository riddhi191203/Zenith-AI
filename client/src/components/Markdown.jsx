import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Only images this app stored. An outside image in someone's post could track who reads it.
const components = {
  img: ({ src, alt }) =>
    src?.startsWith("https://res.cloudinary.com/") ? <img src={src} alt={alt} loading="lazy" /> : <span>{alt}</span>,
};

// GitHub-style markdown, so tables render.
const Markdown = ({ children }) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
    {children}
  </ReactMarkdown>
);

export default Markdown;
