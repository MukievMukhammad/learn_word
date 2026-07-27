import { useEffect } from 'react'
import {
  HashRouter,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'
import { TabBar } from './components/TabBar'
import { useStore } from './store/useStore'
import { Home } from './screens/Home'
import { Topics } from './screens/Topics'
import { TopicDetail } from './screens/TopicDetail'
import { Import } from './screens/Import'
import { Triage } from './screens/Triage'
import { Session } from './screens/Session'
import { Tree } from './screens/Tree'
import { Stats } from './screens/Stats'
import { Settings } from './screens/Settings'

const TAB_ROUTES = ['/', '/topics', '/stats', '/settings']

function Shell() {
  const location = useLocation()
  const showTabs = TAB_ROUTES.includes(location.pathname)
  return (
    <div className="app-shell">
      <div className="safe-top" />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/topics" element={<Topics />} />
        <Route path="/topic/:topicId" element={<TopicDetail />} />
        <Route path="/import/:topicId" element={<Import />} />
        <Route path="/triage/:topicId" element={<Triage />} />
        <Route path="/session/:moundId" element={<Session />} />
        <Route path="/tree/:moundId" element={<Tree />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
      {showTabs && <TabBar />}
    </div>
  )
}

export function App() {
  const loadSettings = useStore((s) => s.loadSettings)
  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
