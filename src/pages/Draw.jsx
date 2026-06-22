import { useState, useEffect, useRef, useCallback } from 'react';
import { getOrCreateData, saveData, generateId } from '../utils/storage';
import WhatsNew from '../components/WhatsNew';
import { playTick, playClick, playWin, playFinish, isMuted, setMuted } from '../utils/sound';
import { burstConfetti } from '../utils/confetti';

// 특정 작물에 대한 학생별 당첨 횟수 계산
function getCropCounts(students, history, cropId) {
  const counts = {};
  students.forEach((s) => (counts[s.id] = 0));
  history.forEach((h) => {
    h.draws.forEach((d) => {
      if (d.cropId !== cropId) return;
      d.winners.forEach((wId) => {
        if (counts[wId] !== undefined) counts[wId]++;
      });
    });
  });
  return counts;
}

// 작물별 라운드로빈 추출 (N명)
// 그 작물을 가장 적게 받은 학생부터 한 명씩 → 전원 1번씩 받기 전엔 2번 못 받음
function cropRoundRobinSample(candidates, counts, n) {
  const local = { ...counts }; // 같은 추첨 내 차수 반영용 복사본
  const pool = [...candidates];
  const result = [];
  while (result.length < n && pool.length > 0) {
    const minCount = Math.min(...pool.map((s) => local[s.id] ?? 0));
    // 최소 횟수 그룹(이번 라운드 후보)을 섞어서 그 안에서만 추첨
    const tier = pool.filter((s) => (local[s.id] ?? 0) === minCount).sort(() => Math.random() - 0.5);
    for (const s of tier) {
      if (result.length >= n) break;
      result.push(s);
      pool.splice(pool.indexOf(s), 1);
      local[s.id] = minCount + 1;
    }
  }
  return result;
}

// 완전 랜덤 추출 (N명)
function randomSample(candidates, n) {
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

// --- 슬롯머신 애니메이션 컴포넌트 ---
function SlotMachine({ candidates, winner, onComplete }) {
  const [displayName, setDisplayName] = useState('');
  const [phase, setPhase] = useState('spinning'); // spinning | slowing | done
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (candidates.length === 0) return;

    let speed = 50;
    let count = 0;

    function tick() {
      const randomIdx = Math.floor(Math.random() * candidates.length);
      setDisplayName(candidates[randomIdx].name);
      playTick();
      count++;

      if (count > 15) {
        setPhase('slowing');
        speed = Math.min(speed + 30, 300);
      }

      if (count > 25) {
        clearInterval(intervalRef.current);
        setDisplayName(winner.name);
        setPhase('done');
        playWin();
        timeoutRef.current = setTimeout(() => onComplete(), 800);
        return;
      }

      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(tick, speed);
    }

    intervalRef.current = setInterval(tick, speed);

    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
    };
  }, [candidates, winner, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div
        className={`text-5xl font-bold transition-all duration-200 ${
          phase === 'done'
            ? 'text-green-600 scale-125'
            : phase === 'slowing'
            ? 'text-yellow-600'
            : 'text-gray-700'
        }`}
      >
        {displayName || '...'}
      </div>
      {phase === 'done' && (
        <div className="mt-4 text-green-500 text-lg font-semibold animate-bounce">🎉 당첨!</div>
      )}
    </div>
  );
}

export default function Draw() {
  const [data, setData] = useState(() => getOrCreateData());
  const [selectedCrops, setSelectedCrops] = useState({});
  const [quantities, setQuantities] = useState({});
  const [excludedStudents, setExcludedStudents] = useState({});
  const [fairMode, setFairMode] = useState(true);
  const [mode, setMode] = useState('batch'); // 'batch' | 'slot'
  const [phase, setPhase] = useState('setup'); // 'setup' | 'drawing' | 'result'
  const [toast, setToast] = useState('');
  const [muted, setMutedState] = useState(isMuted());

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playClick(); // 켜질 때 미리듣기
  }

  // 모드 B (batch) 결과
  const [batchResults, setBatchResults] = useState([]);

  // 모드 A (slot) 상태
  const [slotQueue, setSlotQueue] = useState([]); // { crop, winners: [] }
  const [slotCropIdx, setSlotCropIdx] = useState(0);
  const [slotWinnerIdx, setSlotWinnerIdx] = useState(0);
  const [slotRevealed, setSlotRevealed] = useState([]); // { crop, winner }
  const [slotDone, setSlotDone] = useState(false);
  const [slotAnimating, setSlotAnimating] = useState(false);

  // 데이터 새로고침
  useEffect(() => {
    setData(getOrCreateData());
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  const students = data.students || [];
  const crops = data.crops || [];
  const history = data.history || [];

  // 참여 학생 (제외하지 않은 학생)
  const activeStudents = students.filter((s) => !excludedStudents[s.id]);

  // 작물 선택 토글
  function toggleCrop(cropId) {
    setSelectedCrops((prev) => {
      const next = { ...prev };
      if (next[cropId]) {
        delete next[cropId];
        const q = { ...quantities };
        delete q[cropId];
        setQuantities(q);
      } else {
        next[cropId] = true;
        setQuantities((prev) => ({ ...prev, [cropId]: 1 }));
      }
      return next;
    });
  }

  // 수확량 변경
  function setQty(cropId, val) {
    const num = Math.max(1, Math.min(parseInt(val) || 1, activeStudents.length));
    setQuantities((prev) => ({ ...prev, [cropId]: num }));
  }

  // 학생 제외 토글
  function toggleExclude(studentId) {
    setExcludedStudents((prev) => {
      const next = { ...prev };
      if (next[studentId]) delete next[studentId];
      else next[studentId] = true;
      return next;
    });
  }

  // 전체 참여/제외
  function setAllStudents(include) {
    if (include) {
      setExcludedStudents({});
    } else {
      const all = {};
      students.forEach((s) => (all[s.id] = true));
      setExcludedStudents(all);
    }
  }

  // 유효성 검사
  function canDraw() {
    const selectedIds = Object.keys(selectedCrops);
    if (selectedIds.length === 0) return false;
    if (activeStudents.length === 0) return false;
    for (const cropId of selectedIds) {
      if (!quantities[cropId] || quantities[cropId] < 1) return false;
    }
    return true;
  }

  // ============ 뽑기 실행 ============
  function executeDraw() {
    if (!canDraw()) return;

    const selectedCropIds = Object.keys(selectedCrops);
    const draws = [];

    // 각 작물별로 추첨
    const allUsed = new Set();
    for (const cropId of selectedCropIds) {
      const crop = crops.find((c) => c.id === cropId);
      const qty = quantities[cropId];
      const candidates = activeStudents.filter((s) => !allUsed.has(s.id));

      let winners;
      if (fairMode) {
        // 작물별 라운드로빈: 그 작물을 적게 받은 학생부터
        const counts = getCropCounts(activeStudents, history, cropId);
        winners = cropRoundRobinSample(candidates, counts, qty);
      } else {
        winners = randomSample(candidates, qty);
      }

      draws.push({
        cropId: crop.id,
        cropName: crop.name,
        cropEmoji: crop.emoji,
        winners: winners.map((w) => w.id),
        winnerNames: winners.map((w) => w.name),
        mode: mode === 'batch' ? 'batch' : 'one-by-one',
      });

      // 이미 뽑힌 학생은 다음 작물에서 제외하지 않음 (복수 작물 시 중복 가능)
    }

    if (mode === 'batch') {
      setBatchResults(draws);
      setPhase('result');
      saveHistory(draws);
      playWin();
      burstConfetti();
    } else {
      // 슬롯머신 모드
      setSlotQueue(draws);
      setSlotCropIdx(0);
      setSlotWinnerIdx(0);
      setSlotRevealed([]);
      setSlotDone(false);
      setSlotAnimating(true);
      setPhase('drawing');
    }
  }

  // 히스토리 저장
  function saveHistory(draws) {
    const newHistory = {
      id: generateId('h'),
      date: new Date().toISOString().slice(0, 10),
      draws: draws.map(({ cropId, cropName, cropEmoji, winners, mode }) => ({
        cropId,
        cropName,
        cropEmoji,
        winners,
        mode,
      })),
      excluded: Object.keys(excludedStudents),
      memo: '',
    };
    const newData = { ...data, history: [...data.history, newHistory] };
    saveData(newData);
    setData(newData);
  }

  // 슬롯머신 — 현재 winner
  const currentSlotDraw = slotQueue[slotCropIdx];
  const currentWinnerId = currentSlotDraw?.winners?.[slotWinnerIdx];
  const currentWinner = students.find((s) => s.id === currentWinnerId);

  const handleSlotComplete = useCallback(() => {
    setSlotAnimating(false);
    setSlotRevealed((prev) => [
      ...prev,
      {
        crop: currentSlotDraw,
        winner: currentWinner,
      },
    ]);
  }, [currentSlotDraw, currentWinner]);

  function nextSlot() {
    const draw = slotQueue[slotCropIdx];
    if (slotWinnerIdx + 1 < draw.winners.length) {
      setSlotWinnerIdx(slotWinnerIdx + 1);
      setSlotAnimating(true);
    } else if (slotCropIdx + 1 < slotQueue.length) {
      setSlotCropIdx(slotCropIdx + 1);
      setSlotWinnerIdx(0);
      setSlotAnimating(true);
    } else {
      setSlotDone(true);
      saveHistory(slotQueue);
      playFinish();
      burstConfetti({ count: 120, duration: 2000 });
    }
  }

  // 리셋
  function resetDraw() {
    setPhase('setup');
    setSelectedCrops({});
    setQuantities({});
    setBatchResults([]);
    setSlotQueue([]);
    setSlotRevealed([]);
    setSlotDone(false);
    setSlotAnimating(false);
    setData(getOrCreateData());
  }

  // ============ 렌더링 ============

  // 학생/작물 미등록 안내
  if (students.length === 0 || crops.length === 0) {
    return (
      <div className="p-4 pb-24 max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-center mb-6 text-green-700">🎰 뽑기</h1>
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📝</p>
          {students.length === 0 && <p className="text-sm mb-1">학생을 먼저 등록해주세요</p>}
          {crops.length === 0 && <p className="text-sm mb-1">작물을 먼저 등록해주세요</p>}
          <p className="text-xs text-gray-300 mt-2">설정 탭에서 학생을, 작물 탭에서 작물을 등록하세요</p>
        </div>
      </div>
    );
  }

  // ---- 결과 화면 (모드 B: 한꺼번에) ----
  if (phase === 'result') {
    return (
      <div className="p-4 pb-24 max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-center mb-6 text-green-700">🎉 뽑기 결과</h1>
        {batchResults.map((draw, i) => (
          <section key={i} className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">
              {draw.cropEmoji} {draw.cropName}
              <span className="text-sm font-normal text-gray-500 ml-2">{draw.winnerNames.length}명</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {draw.winnerNames.map((name, j) => (
                <span
                  key={j}
                  className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-3 py-2 rounded-xl text-sm font-medium animate-[fadeIn_0.3s_ease-in-out]"
                  style={{ animationDelay: `${j * 0.1}s`, animationFillMode: 'both' }}
                >
                  {draw.cropEmoji} {name}
                </span>
              ))}
            </div>
          </section>
        ))}
        <button
          onClick={resetDraw}
          className="w-full bg-green-600 text-white py-3 rounded-2xl text-base font-semibold hover:bg-green-700 transition-colors"
        >
          🔄 다시 뽑기
        </button>
        <Footer />
      </div>
    );
  }

  // ---- 슬롯머신 진행 화면 (모드 A) ----
  if (phase === 'drawing') {
    const totalWinners = slotQueue.reduce((sum, d) => sum + d.winners.length, 0);
    const revealedCount = slotRevealed.length;

    return (
      <div className="p-4 pb-24 max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-center mb-2 text-green-700">🎰 뽑기 중</h1>
        <p className="text-center text-sm text-gray-500 mb-4">
          {revealedCount + (slotDone ? 0 : 1)} / {totalWinners}
        </p>

        {!slotDone && currentSlotDraw && (
          <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h2 className="text-center text-lg font-semibold text-gray-800 mb-2">
              {currentSlotDraw.cropEmoji} {currentSlotDraw.cropName}
            </h2>
            {slotAnimating ? (
              <SlotMachine
                candidates={activeStudents}
                winner={currentWinner}
                onComplete={handleSlotComplete}
              />
            ) : (
              <div className="flex flex-col items-center py-6">
                <div className="text-4xl font-bold text-green-600 mb-2">{currentWinner?.name}</div>
                <div className="text-green-500 text-lg mb-4">🎉 당첨!</div>
                <button
                  onClick={() => {
                    playClick();
                    nextSlot();
                  }}
                  className="bg-green-600 text-white px-6 py-3 rounded-2xl text-base font-semibold hover:bg-green-700 transition-colors"
                >
                  다음 뽑기 ▶
                </button>
              </div>
            )}
          </section>
        )}

        {slotDone && (
          <div className="text-center py-4 mb-4">
            <p className="text-2xl font-bold text-green-600 mb-2">✅ 뽑기 완료!</p>
            <p className="text-sm text-gray-500">모든 추첨이 끝났습니다</p>
          </div>
        )}

        {/* 이미 뽑힌 결과 */}
        {slotRevealed.length > 0 && (
          <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">뽑힌 학생</h3>
            <div className="flex flex-wrap gap-2">
              {slotRevealed.map((r, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1.5 rounded-xl text-sm"
                >
                  {r.crop.cropEmoji} {r.winner?.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {slotDone && (
          <button
            onClick={resetDraw}
            className="w-full bg-green-600 text-white py-3 rounded-2xl text-base font-semibold hover:bg-green-700 transition-colors"
          >
            🔄 다시 뽑기
          </button>
        )}
      </div>
    );
  }

  // ---- 설정 화면 (기본) ----
  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm z-50 animate-bounce">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-center gap-2 mb-6">
        <h1 className="text-2xl font-bold text-green-700">🎰 뽑기</h1>
        <WhatsNew />
        <button
          onClick={toggleMute}
          className="text-xs bg-gray-50 text-gray-500 px-3 py-1.5 rounded-full hover:bg-gray-100 transition-colors"
          title={muted ? '효과음 켜기' : '효과음 끄기'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>

      {/* 1. 작물 선택 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">🌱 오늘의 작물</h2>
        <div className="grid grid-cols-2 gap-2">
          {crops.map((crop) => (
            <button
              key={crop.id}
              onClick={() => toggleCrop(crop.id)}
              className={`flex items-center gap-2 px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                selectedCrops[crop.id]
                  ? 'bg-green-100 text-green-700 ring-2 ring-green-400'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span className="text-xl">{crop.emoji}</span>
              <span>{crop.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. 수확량 입력 */}
      {Object.keys(selectedCrops).length > 0 && (
        <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">📦 수확량 (나눠줄 개수)</h2>
          <div className="space-y-3">
            {Object.keys(selectedCrops).map((cropId) => {
              const crop = crops.find((c) => c.id === cropId);
              if (!crop) return null;
              return (
                <div key={cropId} className="flex items-center gap-3">
                  <span className="text-lg">{crop.emoji}</span>
                  <span className="text-sm text-gray-700 flex-1">{crop.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setQty(cropId, (quantities[cropId] || 1) - 1)}
                      className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center text-lg hover:bg-gray-200"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      value={quantities[cropId] || 1}
                      onChange={(e) => setQty(cropId, e.target.value)}
                      className="w-12 text-center border border-gray-300 rounded-lg py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                      min={1}
                      max={activeStudents.length}
                    />
                    <button
                      onClick={() => setQty(cropId, (quantities[cropId] || 1) + 1)}
                      className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center text-lg hover:bg-gray-200"
                    >
                      +
                    </button>
                    <span className="text-xs text-gray-400 ml-1">명</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. 참여 학생 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">
            👩‍🎓 참여 학생
            <span className="text-green-600 text-base font-normal ml-1">
              ({activeStudents.length}/{students.length}명)
            </span>
          </h2>
          <div className="flex gap-1">
            <button
              onClick={() => setAllStudents(true)}
              className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-lg hover:bg-green-100"
            >
              전체 참여
            </button>
            <button
              onClick={() => setAllStudents(false)}
              className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded-lg hover:bg-red-100"
            >
              전체 제외
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {students.map((student) => {
            const excluded = !!excludedStudents[student.id];
            return (
              <button
                key={student.id}
                onClick={() => toggleExclude(student.id)}
                className={`px-2 py-2 rounded-xl text-sm font-medium transition-all ${
                  excluded
                    ? 'bg-gray-100 text-gray-400 line-through'
                    : 'bg-green-50 text-green-700'
                }`}
              >
                {student.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. 뽑기 옵션 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">⚙️ 뽑기 옵션</h2>

        {/* 모드 선택 */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode('slot')}
            className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all ${
              mode === 'slot'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            🎰 1명씩 뽑기
          </button>
          <button
            onClick={() => setMode('batch')}
            className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all ${
              mode === 'batch'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            👥 한꺼번에 뽑기
          </button>
        </div>

        {/* 공정 모드 */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">⚖️ 공정 모드</p>
            <p className="text-xs text-gray-400">같은 작물은 전원 1번씩 받은 뒤 다시 추첨</p>
          </div>
          <button
            onClick={() => setFairMode(!fairMode)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              fairMode ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${
                fairMode ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 5. 뽑기 실행 버튼 */}
      <button
        onClick={() => {
          playClick();
          executeDraw();
        }}
        disabled={!canDraw()}
        className={`w-full py-4 rounded-2xl text-lg font-bold transition-all ${
          canDraw()
            ? 'bg-green-600 text-white hover:bg-green-700 active:scale-[0.98] shadow-lg shadow-green-200'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
        }`}
      >
        {mode === 'slot' ? '🎰 뽑기 시작!' : '🎲 한꺼번에 뽑기!'}
      </button>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="text-center py-6">
      <p className="text-xs text-[#64748b]">
        © 2026{' '}
        <a href="https://mumuclass.kr" target="_blank" rel="noopener noreferrer" className="hover:underline">
          무궁무진클래스
        </a>{' '}
        · 바이브 용쌤
      </p>
    </footer>
  );
}
