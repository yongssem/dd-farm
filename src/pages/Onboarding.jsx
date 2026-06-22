import { useState } from 'react';
import { getOrCreateData, saveData, generateId } from '../utils/storage';
import WhatsNew from '../components/WhatsNew';

const STEPS = ['welcome', 'className', 'students', 'crops', 'done'];

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState(() => getOrCreateData());
  const [className, setClassName] = useState('');
  const [bulkText, setBulkText] = useState('');

  function persist(newData) {
    saveData(newData);
    setData({ ...newData });
  }

  function next() {
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function prev() {
    setStep((s) => Math.max(s - 1, 0));
  }

  // 학급 이름 저장 & 다음
  function saveClassName() {
    const trimmed = className.trim();
    if (!trimmed) return;
    const newData = { ...data, classInfo: { ...data.classInfo, name: trimmed } };
    persist(newData);
    next();
  }

  // 학생 저장 & 다음
  function saveStudents() {
    const names = bulkText
      .split('\n')
      .map((n) => n.trim())
      .filter((n) => n.length > 0);
    if (names.length === 0) return;
    const newStudents = names.map((name) => ({
      id: generateId('s'),
      name,
      active: true,
    }));
    const newData = { ...data, students: newStudents };
    persist(newData);
    next();
  }

  // 작물 삭제
  function removeCrop(cropId) {
    const newData = { ...data, crops: data.crops.filter((c) => c.id !== cropId) };
    persist(newData);
  }

  // 완료
  function finish() {
    onComplete();
  }

  const currentStep = STEPS[step];

  // ===== 환영(랜딩): 이미지 풀스크린 =====
  if (currentStep === 'welcome') {
    return (
      <div className="relative min-h-screen w-full overflow-hidden">
        {/* 배경 이미지 (꽉 차게) */}
        <img
          src="/landing.jpg"
          alt="아이들과 함께 텃밭에서 수확하는 모습"
          className="absolute inset-0 w-full h-full object-cover [image-rendering:pixelated]"
        />
        {/* 하단 스크림 — 글씨 가독성 확보 */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

        {/* 업데이트 소식 (우측 상단) */}
        <div className="absolute top-4 right-4 z-20">
          <WhatsNew />
        </div>

        {/* 콘텐츠 (하단 정렬) */}
        <div className="relative z-10 min-h-screen flex flex-col justify-end items-center px-6 pb-10">
          <div className="w-full max-w-sm text-center">
            <h1 className="text-3xl font-extrabold text-white mb-3 [text-shadow:0_2px_10px_rgba(0,0,0,0.7)]">
              🌱 뚝딱텃밭에 오신 걸<br />환영합니다!
            </h1>
            <p className="text-sm text-white/95 mb-7 leading-relaxed [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
              교실 텃밭 수확물을 공정하게 나눠주는<br />
              랜덤 추첨 앱이에요 🎰
            </p>
            <button
              onClick={next}
              className="w-full bg-green-600 text-white py-4 rounded-2xl text-base font-bold hover:bg-green-700 transition-colors shadow-lg shadow-black/30 active:scale-[0.98]"
            >
              시작하기 →
            </button>
            <footer className="mt-6">
              <p className="text-xs text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.8)]">
                © 2026{' '}
                <a
                  href="https://mumuclass.kr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  무궁무진클래스
                </a>{' '}
                · 바이브 용쌤
              </p>
            </footer>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* 진행 표시 */}
        <div className="flex justify-center gap-1.5 mb-8">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i <= step ? 'bg-green-500 w-8' : 'bg-gray-200 w-4'
              }`}
            />
          ))}
        </div>

        {/* ===== 학급 이름 ===== */}
        {currentStep === 'className' && (
          <div>
            <div className="text-center mb-6">
              <p className="text-4xl mb-2">🏫</p>
              <h2 className="text-xl font-bold text-gray-800">학급 이름을 입력해주세요</h2>
              <p className="text-sm text-gray-400 mt-1">예: 삼향초 5-2</p>
            </div>
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="학급 이름"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3.5 text-base text-center focus:outline-none focus:border-green-400 transition-colors mb-4"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && saveClassName()}
            />
            <div className="flex gap-2">
              <button
                onClick={prev}
                className="px-6 py-3 rounded-2xl text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
              >
                ← 이전
              </button>
              <button
                onClick={saveClassName}
                disabled={!className.trim()}
                className={`flex-1 py-3 rounded-2xl text-base font-semibold transition-colors ${
                  className.trim()
                    ? 'bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-200'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                다음 →
              </button>
            </div>
          </div>
        )}

        {/* ===== 학생 명단 ===== */}
        {currentStep === 'students' && (
          <div>
            <div className="text-center mb-6">
              <p className="text-4xl mb-2">👩‍🎓</p>
              <h2 className="text-xl font-bold text-gray-800">학생 명단을 입력해주세요</h2>
              <p className="text-sm text-gray-400 mt-1">한 줄에 한 명씩 입력하세요</p>
            </div>
            <textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={"김민수\n이지은\n박서준\n최유나"}
              rows={8}
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-green-400 transition-colors resize-none mb-2"
              autoFocus
            />
            <p className="text-xs text-gray-400 text-right mb-4">
              {bulkText.split('\n').filter((n) => n.trim()).length}명 입력됨
            </p>
            <div className="flex gap-2">
              <button
                onClick={prev}
                className="px-6 py-3 rounded-2xl text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
              >
                ← 이전
              </button>
              <button
                onClick={saveStudents}
                disabled={bulkText.split('\n').filter((n) => n.trim()).length === 0}
                className={`flex-1 py-3 rounded-2xl text-base font-semibold transition-colors ${
                  bulkText.split('\n').filter((n) => n.trim()).length > 0
                    ? 'bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-200'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                다음 →
              </button>
            </div>
          </div>
        )}

        {/* ===== 작물 확인 ===== */}
        {currentStep === 'crops' && (
          <div>
            <div className="text-center mb-6">
              <p className="text-4xl mb-2">🌱</p>
              <h2 className="text-xl font-bold text-gray-800">기본 작물을 확인해주세요</h2>
              <p className="text-sm text-gray-400 mt-1">나중에 작물 탭에서 수정할 수 있어요</p>
            </div>
            <div className="space-y-2 mb-6">
              {data.crops.map((crop) => (
                <div key={crop.id} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{crop.emoji}</span>
                    <span className="text-sm font-medium text-gray-700">{crop.name}</span>
                  </div>
                  <button
                    onClick={() => removeCrop(crop.id)}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                  >
                    삭제
                  </button>
                </div>
              ))}
              {data.crops.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-4">작물이 없습니다. 나중에 추가할 수 있어요.</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={prev}
                className="px-6 py-3 rounded-2xl text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
              >
                ← 이전
              </button>
              <button
                onClick={next}
                className="flex-1 py-3 rounded-2xl text-base font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors shadow-lg shadow-green-200"
              >
                다음 →
              </button>
            </div>
          </div>
        )}

        {/* ===== 완료 ===== */}
        {currentStep === 'done' && (
          <div className="text-center">
            <p className="text-6xl mb-4">🎉</p>
            <h1 className="text-2xl font-bold text-green-700 mb-2">준비 완료!</h1>
            <p className="text-sm text-gray-500 mb-2">
              <span className="font-semibold text-green-600">{data.classInfo.name}</span> 학급
            </p>
            <p className="text-sm text-gray-500 mb-8">
              학생 {data.students.length}명 · 작물 {data.crops.length}종
            </p>
            <button
              onClick={finish}
              className="w-full bg-green-600 text-white py-3.5 rounded-2xl text-base font-semibold hover:bg-green-700 transition-colors shadow-lg shadow-green-200"
            >
              🎰 뽑기 시작하기!
            </button>
          </div>
        )}

        {/* 푸터 */}
        <footer className="text-center mt-12">
          <p className="text-xs text-[#64748b]">
            © 2026{' '}
            <a href="https://mumuclass.kr" target="_blank" rel="noopener noreferrer" className="hover:underline">
              무궁무진클래스
            </a>{' '}
            · 바이브 용쌤
          </p>
        </footer>
      </div>
    </div>
  );
}
