import { AppWindow, Binary, Blocks, Bot, BrainCircuit, Container, Database, FileCode, FileSearch, PanelsTopLeft, ShieldCheck, type LucideIcon } from 'lucide-react'

export const SUBJECT_ICON: Record<string, LucideIcon> = { foundations: Blocks, web: PanelsTopLeft, python: FileCode, dsa: Binary, databases: Database, devops: Container, llm: BrainCircuit, rag: FileSearch, 'ai-apps': Bot, security: ShieldCheck, vbnet: AppWindow }
