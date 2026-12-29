import Markdown from "react-markdown";

const PostView = ({ title, cover, article }) => (
  <article>
    {cover && <img src={cover} alt="" className="mb-4 max-h-80 w-full rounded-xl object-cover" />}
    <div className="prose prose-slate max-w-none">
      <h1>{title}</h1>
      <Markdown>{article}</Markdown>
    </div>
  </article>
);

export default PostView;
