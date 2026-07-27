import { NavLink } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Сегодня', icon: 'home' },
  { to: '/topics', label: 'Темы', icon: 'layers' },
  { to: '/stats', label: 'Прогресс', icon: 'activity' },
  { to: '/settings', label: 'Настройки', icon: 'settings' },
]

export function TabBar() {
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.to === '/'}
          className={({ isActive }) => 'tab' + (isActive ? ' tab-active' : '')}
        >
          <Icon name={t.icon} size={22} />
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
