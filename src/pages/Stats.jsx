import { useState, useEffect, useMemo } from 'react';
import { getOrCreateData } from '../utils/storage';

export default function Stats() {
  const [data, setData] = useState(() => getOrCreateData());
  const [tab, setTab] = useState('students'); // 'students' | 'fairness'
  const [sort, setSort] = useState('desc'); // 'desc' | 'asc' | 'name'

  useEffect(() => {
    setData(getOrCreateData());
  }, []);

  const students = data.students || [];
  const crops = data.crops || [];
  const history = data.history || [];

  // 학생별 통계 계산
  const studentStats = useMemo(() => {
    const stats = {};
    students.forEach((s) => {
      stats[s.id] = { id: s.id, name: s.name, total: 0, byCrop: {}, lastDate: null };
    });

    history.forEach((h) => {
      h.draws.forEach((d) => {
        d.winners.forEach((wId) => {
          if (!stats[wId]) return;
          stats[wId].total++;
          stats[wId].byCrop[d.cropId] = (stats[wId].byCrop[d.cropId] || 0) + 1;
          if (!stats[wId].lastDate || h.date > stats[wId].lastDate) {
            stats[wId].lastDate = h.date;
          }
        });
      });
    });

    return Object.values(stats);
  }, [students, history]);

  // 정렬
  const sorted = useMemo(() => {
    const arr = [...studentStats];
    if (sort === 'desc') arr.sort((a, b) => b.total - a.total);
    else if (sort === 'asc') arr.sort((a, b) => a.total - b.total);
    else arr.sort((a, b) => a.name.localeCompare(b.name));
    return arr;
  }, [studentStats, sort]);

  // 최대 수확 횟수 (막대그래프 비율 계산용)
  const maxTotal = Math.max(...studentStats.map((s) => s.total), 1);

  // 공정성 지수 (표준편차)
  const fairnessIndex = useMemo(() => {
    if (studentStats.length === 0) return 0;
    const totals = studentStats.map((s) => s.total);
    const mean = totals.reduce((a, b) => a + b, 0) / totals.length;
    const variance = totals.reduce((sum, v) => sum + (v - mean) ** 2, 0) / totals.length;
    return Math.sqrt(variance);
  }, [studentStats]);

  // 한 번도 못 받은 학생
  const zeroStudents = studentStats.filter((s) => s.total === 0);

  // 작물 id → 정보 매핑
  const cropMap = {};
  crops.forEach((c) => (cropMap[c.id] = c));

  // 날짜 포맷
  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  // 공정성 등급
  function fairnessGrade() {
    if (studentStats.length === 0) return { label: '-', color: 'text-gray-400' };
    if (fairnessIndex < 0.5) return { label: '매우 공정', color: 'text-green-600' };
    if (fairnessIndex < 1.0) return { label: '공정', color: 'text-green-500' };
    if (fairnessIndex < 2.0) return { label: '보통', color: 'text-yellow-500' };
    return { label: '불균형', color: 'text-red-500' };
  }

  const grade = fairnessGrade();

  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold text-center mb-4 text-green-700">📊 통계</h1>

      {/* 탭 선택 */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('students')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
            tab === 'students' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          👩‍🎓 학생별 통계
        </button>
        <button
          onClick={() => setTab('fairness')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
            tab === 'fairness' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          ⚖️ 공정성 대시보드
        </button>
      </div>

      {students.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-sm">학생을 먼저 등록해주세요</p>
          <p className="text-xs text-gray-300 mt-1">설정 탭에서 학생을 등록하세요</p>
        </div>
      ) : tab === 'students' ? (
        <>
          {/* 정렬 옵션 */}
          <div className="flex gap-1 mb-3">
            {[
              { key: 'desc', label: '많은순' },
              { key: 'asc', label: '적은순' },
              { key: 'name', label: '이름순' },
            ].map((opt) => (
              <button
                key={opt.key}
                onClick={() => setSort(opt.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  sort === opt.key ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* 학생 카드 리스트 */}
          <div className="space-y-2">
            {sorted.map((stat) => (
              <div key={stat.id} className="bg-white rounded-2xl shadow-sm p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-gray-800">{stat.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">마지막: {formatDate(stat.lastDate)}</span>
                    <span className={`text-sm font-bold ${stat.total === 0 ? 'text-red-500' : 'text-green-600'}`}>
                      {stat.total}회
                    </span>
                  </div>
                </div>

                {/* 막대그래프 */}
                <div className="h-5 bg-gray-100 rounded-full overflow-hidden mb-2">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      stat.total === 0 ? 'bg-red-300' : 'bg-green-400'
                    }`}
                    style={{ width: `${Math.max((stat.total / maxTotal) * 100, stat.total > 0 ? 8 : 0)}%` }}
                  />
                </div>

                {/* 작물별 횟수 */}
                {Object.keys(stat.byCrop).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(stat.byCrop).map(([cropId, count]) => {
                      const crop = cropMap[cropId];
                      return (
                        <span key={cropId} className="text-xs bg-gray-50 text-gray-500 px-2 py-0.5 rounded-lg">
                          {crop?.emoji || '🌱'} {count}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        /* ===== 공정성 대시보드 ===== */
        <>
          {/* 공정성 지수 */}
          <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h2 className="text-sm font-semibold text-gray-600 mb-3">공정성 지수</h2>
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <p className={`text-3xl font-bold ${grade.color}`}>{fairnessIndex.toFixed(2)}</p>
                <p className="text-xs text-gray-400 mt-1">표준편차 (낮을수록 공정)</p>
              </div>
              <div className={`text-lg font-bold ${grade.color} bg-gray-50 px-4 py-2 rounded-xl`}>
                {grade.label}
              </div>
            </div>
          </section>

          {/* 한 번도 못 받은 학생 */}
          {zeroStudents.length > 0 && (
            <section className="bg-red-50 rounded-2xl shadow-sm p-4 mb-4">
              <h2 className="text-sm font-semibold text-red-600 mb-2">
                🚨 아직 한 번도 못 받은 학생 ({zeroStudents.length}명)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {zeroStudents.map((s) => (
                  <span key={s.id} className="bg-red-100 text-red-700 px-2.5 py-1 rounded-lg text-xs font-medium">
                    {s.name}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 전체 학생 수확 횟수 분포 차트 */}
          <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h2 className="text-sm font-semibold text-gray-600 mb-3">전체 수확 횟수 분포</h2>
            <div className="space-y-2">
              {[...studentStats]
                .sort((a, b) => b.total - a.total)
                .map((stat) => (
                  <div key={stat.id} className="flex items-center gap-2">
                    <span className={`text-xs w-16 truncate ${stat.total === 0 ? 'text-red-500 font-semibold' : 'text-gray-600'}`}>
                      {stat.name}
                    </span>
                    <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2 ${
                          stat.total === 0 ? 'bg-red-300' : 'bg-green-400'
                        }`}
                        style={{ width: `${Math.max((stat.total / maxTotal) * 100, stat.total > 0 ? 12 : 0)}%` }}
                      >
                        {stat.total > 0 && (
                          <span className="text-[10px] text-white font-bold">{stat.total}</span>
                        )}
                      </div>
                    </div>
                    <span className={`text-xs font-bold w-6 text-right ${stat.total === 0 ? 'text-red-500' : 'text-gray-600'}`}>
                      {stat.total}
                    </span>
                  </div>
                ))}
            </div>
          </section>

          {/* 요약 */}
          <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h2 className="text-sm font-semibold text-gray-600 mb-3">요약</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-green-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-600">{history.length}</p>
                <p className="text-xs text-gray-500">총 추첨 횟수</p>
              </div>
              <div className="bg-green-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-600">
                  {history.reduce((sum, h) => sum + h.draws.reduce((s, d) => s + d.winners.length, 0), 0)}
                </p>
                <p className="text-xs text-gray-500">총 당첨 건수</p>
              </div>
              <div className="bg-green-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-600">{students.length}</p>
                <p className="text-xs text-gray-500">전체 학생 수</p>
              </div>
              <div className={`rounded-xl p-3 text-center ${zeroStudents.length > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                <p className={`text-2xl font-bold ${zeroStudents.length > 0 ? 'text-red-500' : 'text-green-600'}`}>
                  {zeroStudents.length}
                </p>
                <p className="text-xs text-gray-500">미수확 학생</p>
              </div>
            </div>
          </section>
        </>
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
