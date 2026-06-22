import { useEffect, useState } from 'react';

// 앱 시작 스플래시 — 픽셀 해님 + 로고 (~1.8초 후 페이드아웃)
export default function SplashScreen({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 1500); // 페이드아웃 시작
    const t2 = setTimeout(() => onDone(), 1950); // 완전 제거
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#C8E6F5] via-[#FFF5E1] to-[#A7E8BD] transition-opacity duration-500"
      style={leaving ? { animation: 'splashOut 0.45s ease-in forwards' } : undefined}
    >
      {/* 해님 */}
      <div className="relative mb-6" style={{ animation: 'sunRise 0.9s ease-out both' }}>
        <div
          className="absolute inset-0 flex items-center justify-center text-7xl"
          style={{ animation: 'spinSlow 8s linear infinite' }}
        >
          ☀️
        </div>
        <div className="text-7xl opacity-0">☀️</div>
      </div>

      {/* 로고 */}
      <h1
        className="text-4xl font-extrabold text-green-700 mb-2 [text-shadow:2px_2px_0_#fff]"
        style={{ animation: 'popIn 0.6s ease-out 0.4s both' }}
      >
        🌱 뚝딱텃밭
      </h1>
      <p
        className="text-sm text-green-800/70 font-medium"
        style={{ animation: 'popIn 0.6s ease-out 0.7s both' }}
      >
        교실 수확물 공정 추첨
      </p>

      {/* 떠다니는 작물 */}
      <div className="flex gap-4 mt-8 text-3xl">
        {['🍅', '🍆', '🥒', '🫑'].map((e, i) => (
          <span
            key={i}
            style={{ animation: `float 2s ease-in-out ${i * 0.2}s infinite` }}
          >
            {e}
          </span>
        ))}
      </div>
    </div>
  );
}
