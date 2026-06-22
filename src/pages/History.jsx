import { useState, useEffect } from 'react';
import { getOrCreateData, saveData } from '../utils/storage';

export default function History() {
  const [data, setData] = useState(() => getOrCreateData());
  const [editingMemo, setEditingMemo] = useState(null); // history id
  const [memoText, setMemoText] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setData(getOrCreateData());
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function persist(newData) {
    saveData(newData);
    setData({ ...newData });
  }

  const history = [...(data.history || [])].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const students = data.students || [];

  // 학생 id → 이름 매핑
  const studentMap = {};
  students.forEach((s) => (studentMap[s.id] = s.name));

  // 날짜별 그룹핑
  const grouped = {};
  history.forEach((h) => {
    if (!grouped[h.date]) grouped[h.date] = [];
    grouped[h.date].push(h);
  });
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  // 날짜 포맷
  function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    const weekday = weekdays[d.getDay()];
    return `${month}월 ${day}일 (${weekday})`;
  }

  // 오늘인지 확인
  function isToday(dateStr) {
    return dateStr === new Date().toISOString().slice(0, 10);
  }

  // 메모 저장
  function handleSaveMemo(historyId) {
    const newData = {
      ...data,
      history: data.history.map((h) =>
        h.id === historyId ? { ...h, memo: memoText.trim() } : h
      ),
    };
    persist(newData);
    setEditingMemo(null);
    showToast('메모가 저장되었습니다');
  }

  // 기록 삭제
  function handleDelete(historyId) {
    const newData = {
      ...data,
      history: data.history.filter((h) => h.id !== historyId),
    };
    persist(newData);
    showToast('기록이 삭제되었습니다');
  }

  // 제외 학생 이름 목록
  function excludedNames(excluded) {
    if (!excluded || excluded.length === 0) return null;
    return excluded.map((id) => studentMap[id] || '(삭제됨)').join(', ');
  }

  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm z-50 animate-bounce">
          {toast}
        </div>
      )}

      <h1 className="text-2xl font-bold text-center mb-6 text-green-700">📋 기록</h1>

      {history.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-sm">아직 추첨 기록이 없습니다</p>
          <p className="text-xs text-gray-300 mt-1">뽑기 탭에서 추첨을 진행해보세요</p>
        </div>
      ) : (
        <div className="space-y-6">
          {dates.map((date) => (
            <div key={date}>
              {/* 날짜 헤더 */}
              <div className="flex items-center gap-2 mb-3">
                <div className={`text-sm font-semibold ${isToday(date) ? 'text-green-600' : 'text-gray-600'}`}>
                  {isToday(date) && '🟢 '}
                  {formatDate(date)}
                </div>
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400">{grouped[date].length}회</span>
              </div>

              {/* 해당 날짜의 기록들 */}
              <div className="space-y-3">
                {grouped[date].map((record) => (
                  <div key={record.id} className="bg-white rounded-2xl shadow-sm p-4">
                    {/* 작물별 결과 */}
                    {record.draws.map((draw, i) => (
                      <div key={i} className={i > 0 ? 'mt-3 pt-3 border-t border-gray-100' : ''}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">{draw.cropEmoji}</span>
                          <span className="text-sm font-semibold text-gray-800">{draw.cropName}</span>
                          <span className="text-xs text-gray-400">
                            {draw.mode === 'one-by-one' ? '1명씩' : '한꺼번에'} · {draw.winners.length}명
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {draw.winners.map((wId, j) => (
                            <span
                              key={j}
                              className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-2.5 py-1 rounded-lg text-xs font-medium"
                            >
                              {draw.cropEmoji} {studentMap[wId] || '(삭제됨)'}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* 제외 학생 */}
                    {excludedNames(record.excluded) && (
                      <div className="mt-3 text-xs text-gray-400">
                        결석/제외: {excludedNames(record.excluded)}
                      </div>
                    )}

                    {/* 메모 */}
                    {editingMemo === record.id ? (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <textarea
                          value={memoText}
                          onChange={(e) => setMemoText(e.target.value)}
                          placeholder="메모를 입력하세요"
                          rows={2}
                          className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 resize-none"
                          autoFocus
                        />
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => handleSaveMemo(record.id)}
                            className="flex-1 bg-green-600 text-white py-1.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
                          >
                            저장
                          </button>
                          <button
                            onClick={() => setEditingMemo(null)}
                            className="flex-1 bg-gray-200 text-gray-600 py-1.5 rounded-xl text-sm font-medium hover:bg-gray-300 transition-colors"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-start justify-between gap-2">
                        {record.memo ? (
                          <p className="text-sm text-gray-600 flex-1">💬 {record.memo}</p>
                        ) : (
                          <p className="text-xs text-gray-300 flex-1">메모 없음</p>
                        )}
                        <div className="flex gap-1 shrink-0">
                          <button
                            onClick={() => {
                              setEditingMemo(record.id);
                              setMemoText(record.memo || '');
                            }}
                            className="text-xs text-gray-400 hover:text-green-600 px-2 py-1"
                          >
                            {record.memo ? '수정' : '메모'}
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-xs text-gray-400 hover:text-red-500 px-2 py-1"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 푸터 */}
      <footer className="text-center py-6">
        <p className="text-xs text-[#64748b]">
          © 2026{' '}
          <a href="https://mumuclass.kr" target="_blank" rel="noopener noreferrer" className="hover:underline">
            무궁무진클래스
          </a>{' '}
          · 바이브 용쌤
        </p>
      </footer>
    </div>
  );
}
