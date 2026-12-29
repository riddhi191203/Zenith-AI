import logo from "./favicon.svg";
import { Layers, Hash, Image, Eraser, FileText } from 'lucide-react'

export const assets = {
    logo,
};

export const AiToolsData = [
    {
        title: 'Content Studio',
        description: 'From topic to finished article.',
        Icon: Layers,
        path: '/ai/content-studio'
    },
    {
        title: 'Blog titles',
        description: 'Ten title options to choose from.',
        Icon: Hash,
        path: '/ai/blog-titles'
    },
    {
        title: 'Image generator',
        description: 'Pictures from a text description.',
        Icon: Image,
        path: '/ai/generate-images'
    },
    {
        title: 'Background remover',
        description: 'A transparent cut-out from any photo.',
        Icon: Eraser,
        path: '/ai/remove-background'
    },
    {
        title: 'Resume review',
        description: 'ATS score, gaps and fixes.',
        Icon: FileText,
        path: '/ai/review-resume'
    }
]
