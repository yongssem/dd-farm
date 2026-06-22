import { useState } from 'react';

// 업데이트 소식 (최신순)
const UPDATES = [
  {
    version: 'v1.2',
    date: '2026-06-22',
    items: [
      '앱 시작 스플래시 화면 추가 ☀️',
      '효과음 추가: 슬롯·당첨·클릭 (🔊/🔇 끄기 가능)',
      '당첨 시 파스텔 폭죽 효과 🎉',
      '랜딩 화면 픽셀 일러스트 적용 🌱',
    ],
  },
  {
    version: 'v1.1',
    date: '2026-06-22',
    items: [
      '같은 작물 중복 추첨 문제 수정 ⚖️',
      '공정 모드: 전원이 1번씩 받은 뒤에야 다시 추첨돼요',
    ],
  },
];

export default function WhatsNew() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs bg-green-50 text-green-600 px-3 py-1.5 rounded-full hover:bg-green-100 transition-colors"
      >
        🔔 업데이트 소식
      </button>

      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-in-out]"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full max-h-[80vh] overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-green-700">🔔 업데이트 소식</h2>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {UPDATES.map((u) => (
                <section key={u.version}>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-sm font-bold text-green-600">{u.version}</span>
                    <span className="text-xs text-gray-400">{u.date}</span>
                  </div>
                  <ul className="space-y-1.5">
                    {u.items.map((item, i) => (
                      <li key={i} className="text-sm text-gray-700 flex gap-2">
                        <span className="text-green-400">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
