import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Download, FileText } from "lucide-react";
import api from "../lib/api";
import PrintButton from "../components/PrintButton";
import ResumeReport from "../components/ResumeReport";
import { Field, ToolWorkspace, UploadBox } from "../components/ToolWorkspace";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";
import { downloadText } from "../utils/article";

const MAX_BYTES = 5 * 1024 * 1024;

const recommendations = (report) =>
  [...report.suggestions, ...report.bullets.map((b) => `Rewrite "${b.before}" as "${b.after}"`)]
    .map((item) => `- ${item}`)
    .join("\n");

// The report stays in memory only: resumes are personal, so nothing is kept in the browser.
const ReviewResume = () => {
  const [resume, setResume] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const url = resume?.url;
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const choose = (file) => {
    if (file.type !== "application/pdf") return toast.error("Upload a PDF file.");
    if (file.size > MAX_BYTES) return toast.error("File must be 5MB or smaller.");
    setResume({ file, url: URL.createObjectURL(file) });
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const form = new FormData();
      form.append("resume", resume.file);
      if (jobDescription.trim()) form.append("jobDescription", jobDescription);
      const { data } = await api.post("/api/ai/resume-review", form);
      setResult(data);
      toast.success("Resume reviewed");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolWorkspace
      form={{
        title: "Resume review",
        description: "The PDF isn't stored. Its text is sent to our AI provider.",
        onSubmit: submit,
        loading,
        loadingLabel: "Reading your resume…",
        disabled: !resume,
        submitLabel: "Review resume",
        children: (
          <>
            <Field group label="Your resume">
              <UploadBox
                accept="application/pdf"
                fileName={resume?.file.name}
                details={resume && `${Math.ceil(resume.file.size / 1024)} KB`}
                label="Choose or drop a PDF"
                hint="PDF · up to 5MB"
                onChange={choose}
                onRemove={() => setResume(null)}
              />
            </Field>
            {resume && (
              <a href={resume.url} target="_blank" rel="noreferrer" className="text-sm text-accent underline underline-offset-4">
                Preview PDF
              </a>
            )}
            <Field label="Job description (optional)">
              <textarea
                rows={6}
                maxLength={4000}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a job post to compare against"
                className={`${inputClass} resize-none`}
              />
            </Field>
          </>
        ),
      }}
      result={{
        title: "Report",
        description: result ? "Text saved to your history." : "Score, fixes and job match.",
        icon: FileText,
        content: result,
        emptyTitle: "No report yet",
        emptyDescription: "Upload a PDF to start.",
        expect: ["An estimated score out of 100, with its breakdown", "Stronger wording for weak bullet points", "Missing keywords, if you add a job description"],
        action: result && (
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => copyToClipboard(recommendations(result.report), "Recommendations copied")}
              className="btn btn-secondary"
            >
              <Copy className="h-4 w-4" /> Fixes
            </button>
            <button type="button" onClick={() => downloadText("resume-review", result.content)} className="btn btn-secondary">
              <Download className="h-4 w-4" /> Report
            </button>
            <PrintButton title="Resume review" article={result.content} />
          </div>
        ),
        children: result && <ResumeReport report={result.report} />,
      }}
    />
  );
};

export default ReviewResume;
