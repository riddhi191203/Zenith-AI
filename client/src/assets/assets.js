import logo from "./favicon.svg";
import { Eraser, FileSearch, FileText, Hash, Image, Layers, Megaphone, Palette, Presentation, WandSparkles, Workflow } from 'lucide-react'

export const assets = {
    logo,
};

export const AiToolsData = [
    {
        title: 'Content Studio',
        color: 'tone-studio',
        short: 'Topic to published article',
        description: 'From topic to finished article.',
        detail: 'Titles, a streamed article, section rewrites and a cover. Export as Markdown or PDF.',
        Icon: Layers,
        path: '/ai/content-studio'
    },
    {
        title: 'Blog titles',
        color: 'tone-titles',
        short: 'Ten ideas for one topic',
        description: 'Ten title options to choose from.',
        detail: 'Five to fifteen ideas for one topic. Edit, replace or favourite any of them.',
        Icon: Hash,
        path: '/ai/blog-titles'
    },
    {
        title: 'Image generator',
        color: 'tone-images',
        short: 'Covers from a description',
        description: 'Pictures from a text description.',
        detail: 'Nine styles and four aspect ratios, with help improving your prompt.',
        Icon: Image,
        path: '/ai/generate-images'
    },
    {
        title: 'Background remover',
        color: 'tone-cutout',
        short: 'Clean transparent cut-outs',
        description: 'A transparent cut-out from any photo.',
        detail: 'Drop in a photo, compare before and after, and download a PNG.',
        Icon: Eraser,
        path: '/ai/remove-background'
    },
    {
        title: 'Resume review',
        color: 'tone-resume',
        short: 'Score and stronger bullets',
        description: 'ATS score, gaps and fixes.',
        detail: 'An estimated ATS score, stronger bullet points and an optional job-description match.',
        Icon: FileText,
        path: '/ai/review-resume'
    },
    {
        title: 'Prompt Lab',
        color: 'tone-prompt',
        short: 'Ideas into clear prompts',
        description: 'Write and shorten AI prompts.',
        detail: 'Turn a plain idea into a structured prompt, or shorten one to use fewer tokens.',
        Icon: WandSparkles,
        path: '/ai/prompt-lab'
    }
]

// The tools added later. Listed more compactly than the six tiles, but with the same colour chips.
export const NewerToolsData = [
    { title: 'Social Studio', color: 'tone-social', short: 'Posts, drafts and a calendar', Icon: Megaphone, path: '/ai/social' },
    { title: 'Presentations', color: 'tone-slides', short: 'Slides to PowerPoint or PDF', Icon: Presentation, path: '/ai/presentations' },
    { title: 'Brand Studio', color: 'tone-brand', short: 'Names, colours and logo marks', Icon: Palette, path: '/ai/brand' },
    { title: 'Documents', color: 'tone-documents', short: 'Summarise, question, compare', Icon: FileSearch, path: '/ai/documents' },
    { title: 'Workflows', color: 'tone-workflows', short: 'Chain steps and run them', Icon: Workflow, path: '/ai/workflows' },
]

export const AllToolsData = [...AiToolsData, ...NewerToolsData]
