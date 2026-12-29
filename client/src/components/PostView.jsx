import Markdown from "./Markdown";

const PostView = ({ title, cover, article }) => (
  <article>
    {cover && <img src={cover} alt="" className="mb-6 max-h-80 w-full rounded-lg border border-line object-cover" />}
    <div className="prose max-w-[68ch] break-words">
      {title && <h2 className="mt-0 text-3xl">{title}</h2>}
      <Markdown>{article}</Markdown>
    </div>
  </article>
);

export default PostView;
