import toast from "react-hot-toast";

export const toolOptions = {
  articleLengths: [
    { length: 800, text: "Short", desc: "600 - 800 words" },
    { length: 1200, text: "Medium", desc: "900 - 1200 words" },
    { length: 1600, text: "Long", desc: "1300 - 1600 words" },
  ],
  tones: ["Professional", "Catchy", "Conversational", "Informative", "Emotional"],
  writingStyles: ["Explanatory", "Storytelling", "Step-by-step", "Opinion"],
  titleFormats: ["Listicle", "How-to", "Question", "Comparison", "Ultimate guide", "News-style"],
  languages: ["English", "Hindi", "Spanish", "French", "German", "Portuguese", "Arabic", "Japanese"],
  aspectRatios: ["1:1", "16:9", "9:16", "4:3"],
  blogCategories: [
    "General",
    "Technology",
    "Business",
    "Health",
    "Lifestyle",
    "Education",
    "Travel",
    "Food",
  ],
  imageStyles: [
    "Realistic",
    "Ghibli Style",
    "Anime Style",
    "Cartoon Style",
    "Fantasy Style",
    "3D Style",
    "Portrait Style",
    "Cyberpunk",
    "Cinematic",
  ],
};

// Reports its own outcome: browsers can refuse clipboard access.
export const copyToClipboard = async (value, success = "Copied to clipboard") => {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(success);
  } catch {
    toast.error("Couldn't copy. Select the text and copy it instead.");
  }
};

export const inputClass = "field";
