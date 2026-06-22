import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import TabBar from './components/TabBar';
import SplashScreen from './components/SplashScreen';
import Draw from './pages/Draw';
import History from './pages/History';
import Stats from './pages/Stats';
import Crops from './pages/Crops';
import Settings from './pages/Settings';
import Onboarding from './pages/Onboarding';
import { loadData } from './utils/storage';

function needsOnboarding() {
  const data = loadData();
  return !data || !data.classInfo?.name || data.students?.length === 0;
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(() => needsOnboarding());

  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />;
  }

  if (showOnboarding) {
    return <Onboarding onComplete={() => setShowOnboarding(false)} />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Draw />} />
          <Route path="/history" element={<History />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/crops" element={<Crops />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
        <TabBar />
      </div>
    </Router>
  );
}

export default App;
