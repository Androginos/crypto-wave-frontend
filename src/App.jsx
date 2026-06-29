import LoginGate from './components/LoginGate.jsx'
import Dashboard from './components/Dashboard.jsx'

export default function App() {
  return (
    <LoginGate>
      {({ userLabel, onLogout }) => (
        <div className="min-h-screen w-full font-sans">
          <Dashboard authUser={userLabel} onLogout={onLogout} />
        </div>
      )}
    </LoginGate>
  )
}
