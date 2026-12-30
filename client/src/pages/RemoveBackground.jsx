import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, Eraser, ImageIcon } from "lucide-react";
import api from "../lib/api";
import BeforeAfter from "../components/BeforeAfter";
import { Field, ToolWorkspace, UploadBox } from "../components/ToolWorkspace";
import { attachmentUrl } from "../utils/article";
import { Cutout as CutoutExample } from "../components/Screens";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;

const formatSize = (bytes) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

const RemoveBackground = () => {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  // Frees the preview when the image is replaced or the page is left.
  const url = image?.url;
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const choose = (file) => {
    if (!TYPES.includes(file.type)) return toast.error("Upload a JPG, PNG or WEBP image.");
    if (file.size > MAX_BYTES) return toast.error("File must be 10MB or smaller.");

    const preview = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      setImage({ file, url: preview, width: probe.width, height: probe.height });
      setContent("");
    };
    probe.onerror = () => {
      URL.revokeObjectURL(preview);
      toast.error("That image couldn't be opened.");
    };
    probe.src = preview;
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const form = new FormData();
      form.append("image", image.file);
      const { data } = await api.post("/api/ai/remove-image-background", form);
      setContent(data.content);
      toast.success("Background removed");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolWorkspace
      form={{
        title: "Remove Background",
        description: "Cut out the subject.",
        onSubmit: submit,
        loading,
        loadingLabel: "Removing the background…",
        disabled: !image,
        submitLabel: content ? "Try again" : "Remove background",
        children: (
          <Field group label="Your image">
            <UploadBox
              accept={TYPES.join(",")}
              preview={image?.url}
              fileName={image?.file.name}
              details={image && `${image.width}×${image.height} · ${formatSize(image.file.size)}`}
              label="Choose or drop an image"
              hint="JPG, PNG, WEBP · up to 10MB"
              onChange={choose}
              onRemove={() => {
                setImage(null);
                setContent("");
              }}
            />
          </Field>
        ),
      }}
      result={{
        title: "Result",
        description: content ? "Saved to your history." : "Transparent PNG.",
        icon: ImageIcon,
        emptyIcon: Eraser,
        content: image && content,
        example: <CutoutExample />,
        emptyTitle: "No result yet",
        emptyDescription: "Upload an image to start.",
        action: content && (
          <a href={attachmentUrl(content)} className="btn btn-secondary">
            <Download className="h-4 w-4" /> Download PNG
          </a>
        ),
        children: image && <BeforeAfter before={image.url} after={content} />,
      }}
    />
  );
};

export default RemoveBackground;
