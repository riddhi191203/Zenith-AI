import { Field } from "./ToolWorkspace";
import { inputClass, toolOptions } from "../utils/toolWorkspace";

const fields = {
  audience: { label: "Audience", placeholder: "Students, founders…" },
  purpose: { label: "Purpose", placeholder: "Explain, compare, sell…" },
  tone: { label: "Tone", options: toolOptions.tones },
  writingStyle: { label: "Writing style", options: toolOptions.writingStyles },
  format: { label: "Title format", options: toolOptions.titleFormats },
  category: { label: "Category", options: toolOptions.blogCategories },
  language: { label: "Language", options: toolOptions.languages },
};

// Optional settings; anything left empty is up to the model.
const WritingOptions = ({ names, value, onChange }) => (
  <details className="border-y border-line">
    <summary className="cursor-pointer py-3 text-sm font-medium">More options</summary>
    <div className="grid gap-4 pb-3 pt-1 sm:grid-cols-2">
      {names.map((name) => {
        const { label, placeholder, options } = fields[name];
        const props = {
          value: value[name] || "",
          onChange: (e) => onChange({ [name]: e.target.value }),
          className: inputClass,
        };

        return (
          <Field key={name} label={label}>
            {options ? (
              <select {...props}>
                <option value="">Any</option>
                {options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            ) : (
              <input {...props} maxLength={100} placeholder={placeholder} />
            )}
          </Field>
        );
      })}
    </div>
  </details>
);

export default WritingOptions;
