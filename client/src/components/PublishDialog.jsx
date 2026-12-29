import { useState } from "react";
import ConfirmDialog from "./ConfirmDialog";
import { Field } from "./ToolWorkspace";
import { parseTags } from "../utils/community";
import { inputClass } from "../utils/toolWorkspace";

// Shows exactly what becomes public before it does.
const PublishDialog = ({ image, description, onPublish, onClose }) => {
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState("");

  return (
    <ConfirmDialog
      title="Publish to Community?"
      confirmLabel="Publish"
      onConfirm={() => onPublish({ caption: caption.trim() || undefined, tags: parseTags(tags) })}
      onClose={onClose}
    >
      {image && <img src={image} alt="" className="max-h-48 w-full rounded-md object-contain" />}
      <p>Everyone signed in will see this with your name.</p>
      <Field label="Caption">
        <input
          maxLength={200}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={description.slice(0, 120)}
          className={inputClass}
        />
      </Field>
      <p className="meta">Left empty, the text above is shown in full.</p>
      <Field label="Tags (up to 5, comma separated)">
        <input value={tags} maxLength={160} onChange={(e) => setTags(e.target.value)} className={inputClass} />
      </Field>
    </ConfirmDialog>
  );
};

export default PublishDialog;
