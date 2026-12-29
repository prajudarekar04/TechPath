import raw from '../../content/mindmaps.yaml'
import conns from '../../content/connections.yaml'
export interface MapNode { label: string; topic?: string; key?: boolean; subject?: string; children?: MapNode[] }
export interface MindMap { id: string; title: string; center: string; subject: string | null; description: string; branches: MapNode[] }
export const maps = raw as MindMap[]
export const connections = conns as { from: string; verb: string; to: string; why: string }[]
export const HUES = ['foundations', 'databases', 'llm', 'rag', 'ai-apps', 'security', 'vbnet', 'web', 'python', 'dsa', 'devops']
export const branchHue = (b: MapNode, i: number) => b.subject ?? HUES[i % HUES.length]
