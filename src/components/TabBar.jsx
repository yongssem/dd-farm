import { Link, useLocation } from 'react-router-dom';

const tabs = [
  { id: 'draw', label: '뽑기', icon: '🎰', path: '/' },
  { id: 'history', label: '기록', icon: '📋', path: '/history' },
  { id: 'stats', label: '통계', icon: '📊', path: '/stats' },
  { id: 'crops', label: '작물', icon: '🌱', path: '/crops' },
  { id: 'settings', label: '설정', icon: '⚙️', path: '/settings' },
];

export default function TabBar() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            to={tab.path}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              location.pathname === tab.path
                ? 'text-green-600 bg-green-50'
                : 'text-gray-600 hover:text-green-600'
            }`}
          >
            <span className="text-xl mb-1">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}