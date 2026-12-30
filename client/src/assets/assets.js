import logo from "./favicon.svg";
import { Layers, Hash, Image, Eraser, FileText, WandSparkles } from 'lucide-react'

export const assets = {
    logo,
};

export const AiToolsData = [
    {
        title: 'Content Studio',
        color: 'bg-studio',
        short: 'Topic to published article',
        description: 'From topic to finished article.',
        detail: 'Titles, a streamed article, section rewrites and a cover. Export as Markdown or PDF.',
        Icon: Layers,
        path: '/ai/content-studio'
    },
    {
        title: 'Blog titles',
        color: 'bg-titles',
        short: 'Ten ideas for one topic',
        description: 'Ten title options to choose from.',
        detail: 'Five to fifteen ideas for one topic. Edit, replace or favourite any of them.',
        Icon: Hash,
        path: '/ai/blog-titles'
    },
    {
        title: 'Image generator',
        color: 'bg-images',
        short: 'Covers from a description',
        description: 'Pictures from a text description.',
        detail: 'Nine styles and four aspect ratios, with help improving your prompt.',
        Icon: Image,
        path: '/ai/generate-images'
    },
    {
        title: 'Background remover',
        color: 'bg-cutout',
        short: 'Clean transparent cut-outs',
        description: 'A transparent cut-out from any photo.',
        detail: 'Drop in a photo, compare before and after, and download a PNG.',
        Icon: Eraser,
        path: '/ai/remove-background'
    },
    {
        title: 'Resume review',
        color: 'bg-resume',
        short: 'Score and stronger bullets',
        description: 'ATS score, gaps and fixes.',
        detail: 'An estimated ATS score, stronger bullet points and an optional job-description match.',
        Icon: FileText,
        path: '/ai/review-resume'
    },
    {
        title: 'Prompt Lab',
        color: 'bg-prompt',
        short: 'Ideas into clear prompts',
        description: 'Write and shorten AI prompts.',
        detail: 'Turn a plain idea into a structured prompt, or shorten one to use fewer tokens.',
        Icon: WandSparkles,
        path: '/ai/prompt-lab'
    }
]
