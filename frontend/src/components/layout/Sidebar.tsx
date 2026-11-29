import { NavLink } from 'react-router-dom'
import {
  Leaf,
  LayoutDashboard,
  MessageCircle,
  Calendar,
  Home,
  Wind,
  Calculator,
  Map,
  Users,
  User,
  Info,
  ChevronLeft,
  ChevronRight,
  Globe,
  Moon,
  Sun,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useApp } from '@/hooks/useApp'
import { getTranslations } from '@/i18n/translations'

const languages = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'hi', label: 'HI', full: 'Hindi' },
  { code: 'te', label: 'TE', full: 'Telugu' },
  { code: 'ta', label: 'TA', full: 'Tamil' },
] as const

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  onNavigate?: () => void
}

export default function Sidebar({ collapsed, onToggle, onNavigate }: SidebarProps) {
  const { theme, toggleTheme, language, setLanguage } = useApp()
  const t = getTranslations(language)

  const navItems = [
    { to: '/', icon: Home, label: t.nav_home },
    { to: '/dashboard', icon: LayoutDashboard, label: t.nav_dashboard },
    { to: '/assistant', icon: MessageCircle, label: t.nav_assistant },
    { to: '/routine', icon: Calendar, label: t.nav_routine },
    { to: '/indoor', icon: Wind, label: t.nav_indoor },
    { to: '/calculator', icon: Calculator, label: t.nav_calculator },
    { to: '/map', icon: Map, label: t.nav_map },
    { to: '/community', icon: Users, label: t.nav_community },
    { to: '/profile', icon: User, label: t.nav_profile },
    { to: '/about', icon: Info, label: t.nav_about },
  ]

  return (
    <aside
      className={cn(
        'flex flex-col bg-card border-r border-border h-full transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Sidebar navigation"
    >
      <div
        className={cn(
          'flex items-center gap-2.5 p-4 border-b border-border',
          collapsed && 'justify-center'
        )}
      >
        <div className="flex-shrink-0 w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
          <Leaf className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="font-bold text-emerald-700 dark:text-emerald-400">AirWise</span>
            <span className="font-bold text-foreground"> AI</span>
            <p className="text-[10px] text-muted-foreground truncate">
              Breathe Smarter. Live Cleaner.
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3" aria-label="Main navigation">
        <ul className="space-y-1 px-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors min-h-[40px]',
                    collapsed ? 'justify-center' : '',
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )
                }
                aria-label={collapsed ? label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div
        className={cn(
          'border-t border-border p-3 space-y-2.5',
          collapsed && 'flex flex-col items-center'
        )}
      >
        {!collapsed && (
          <div
            className="flex items-center gap-1 flex-wrap"
            role="group"
            aria-label="Language selection"
          >
            <Globe className="w-4 h-4 text-muted-foreground mr-1" aria-hidden="true" />
            {languages.map(({ code, label, full }) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                aria-label={`Switch language to ${full}`}
                aria-pressed={language === code}
                className={cn(
                  'px-2 py-1 text-xs rounded font-medium transition-colors',
                  language === code
                    ? 'bg-emerald-600 text-white'
                    : 'text-muted-foreground hover:bg-muted'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          className={cn(
            'flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors py-1',
            collapsed && 'justify-center'
          )}
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4" aria-hidden="true" />
          )}
          {!collapsed && <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>}
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="text-xs">Collapse</span>}
        </button>
      </div>
    </aside>
  )
}
