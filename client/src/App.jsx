import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import RequireAuth from './components/RequireAuth'
import Admin from './pages/Admin'
import AuthPage from './pages/AuthPage'
import Community from './pages/Community'
import FactionPage from './pages/FactionPage'
import Insights from './pages/Insights'
import Journal from './pages/Journal'
import JournalEditor from './pages/JournalEditor'
import Landing from './pages/Landing'
import MemberPage from './pages/MemberPage'
import Placeholder from './pages/Placeholder'
import Quiz from './pages/Quiz'
import QuizResult from './pages/QuizResult'
import QuizTake from './pages/QuizTake'
import Settings from './pages/Settings'
import { useTheme } from './theme'

export default function App() {
  const { theme, toggle } = useTheme()
  const { pathname } = useLocation()
  return (
    <>
      {pathname !== '/' && <div className="desk-bg" aria-hidden="true" />}
      <Navbar theme={theme} onToggle={toggle} />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/journal" element={<RequireAuth><Journal /></RequireAuth>} />
        <Route path="/journal/new" element={<RequireAuth><JournalEditor /></RequireAuth>} />
        <Route path="/journal/:id" element={<RequireAuth><JournalEditor /></RequireAuth>} />
        <Route path="/quiz" element={<RequireAuth><Quiz /></RequireAuth>} />
        <Route path="/quiz/take" element={<RequireAuth><QuizTake /></RequireAuth>} />
        <Route path="/quiz/result/:id" element={<RequireAuth><QuizResult /></RequireAuth>} />
        <Route path="/community" element={<RequireAuth><Community /></RequireAuth>} />
        <Route path="/community/factions/:id" element={<RequireAuth><FactionPage /></RequireAuth>} />
        <Route path="/community/u/:username" element={<RequireAuth><MemberPage /></RequireAuth>} />
        <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
        <Route path="/insights" element={<RequireAuth><Insights /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth role="admin"><Admin /></RequireAuth>} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
    </>
  )
}
