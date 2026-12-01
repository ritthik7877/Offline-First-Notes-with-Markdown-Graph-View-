import { Moon, Sun } from 'lucide-react'

interface Props {
  theme: 'light' | 'dark'
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: Props) {
  return <button className="icon-button" title="Toggle theme" aria-label="Toggle dark or light theme" onClick={onToggle}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</button>
}
