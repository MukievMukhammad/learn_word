import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import type { ReactNode } from 'react'

interface Props {
  title?: string
  onBack?: () => void
  right?: ReactNode
}

/** Компактная шапка экрана с кнопкой «назад» (для вложенных экранов). */
export function AppHeader({ title, onBack, right }: Props) {
  const nav = useNavigate()
  return (
    <header className="app-header">
      <button
        className="icon-btn"
        aria-label="Назад"
        onClick={() => (onBack ? onBack() : nav(-1))}
      >
        <Icon name="chevron-left" size={24} />
      </button>
      {title && <span className="app-header-title">{title}</span>}
      <div className="app-header-right">{right}</div>
    </header>
  )
}
