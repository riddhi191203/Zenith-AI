import Markdown from "./Markdown";

const PostView = ({ title, cover, article }) => (
  <article>
    {cover && <img src={cover} alt="" className="mb-6 max-h-80 w-full rounded-lg border border-line object-cover" />}
    <div className="prose prose-neutral max-w-[68ch] text-ink">
      {title && <h1>{title}</h1>}
      <Markdown>{article}</Markdown>
    </div>
  </article>
);

export default PostView;
