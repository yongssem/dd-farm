import { useState, useRef } from 'react';
import { getOrCreateData, saveData, clearData, exportData, importData, generateId } from '../utils/storage';

export default function Settings() {
  const [data, setData] = useState(() => getOrCreateData());
  const [className, setClassName] = useState(data.classInfo.name);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [newName, setNewName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function persist(newData) {
    saveData(newData);
    setData({ ...newData });
  }

  // 학급 이름 저장
  function handleSaveClassName() {
    const trimmed = className.trim();
    if (!trimmed) return;
    const newData = { ...data, classInfo: { ...data.classInfo, name: trimmed } };
    persist(newData);
    showToast('학급 이름이 저장되었습니다');
  }

  // 학생 한 명 추가
  function handleAddStudent() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const newStudent = { id: generateId('s'), name: trimmed, active: true };
    const newData = { ...data, students: [...data.students, newStudent] };
    persist(newData);
    setNewName('');
  }

  // 학생 일괄 등록
  function handleBulkAdd() {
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
    const newData = { ...data, students: [...data.students, ...newStudents] };
    persist(newData);
    setBulkText('');
    setShowBulk(false);
    showToast(`${names.length}명이 등록되었습니다`);
  }

  // 학생 삭제
  function handleDeleteStudent(id) {
    const newData = { ...data, students: data.students.filter((s) => s.id !== id) };
    persist(newData);
  }

  // 학생 이름 수정 시작
  function startEdit(student) {
    setEditingId(student.id);
    setEditName(student.name);
  }

  // 학생 이름 수정 저장
  function handleSaveEdit(id) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const newData = {
      ...data,
      students: data.students.map((s) => (s.id === id ? { ...s, name: trimmed } : s)),
    };
    persist(newData);
    setEditingId(null);
  }

  // 데이터 백업 (JSON 다운로드)
  function handleExport() {
    const json = exportData();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `뚝딱텃밭_백업_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('백업 파일이 다운로드되었습니다');
  }

  // 데이터 복원 (JSON 업로드)
  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = importData(ev.target.result);
        setData({ ...imported });
        setClassName(imported.classInfo.name);
        showToast('데이터가 복원되었습니다');
      } catch {
        showToast('올바른 백업 파일이 아닙니다');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // 전체 초기화
  function handleReset() {
    clearData();
    setShowResetConfirm(false);
    showToast('모든 데이터가 초기화되었습니다');
    setTimeout(() => window.location.reload(), 500);
  }

  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold text-center mb-6 text-green-700">⚙️ 설정</h1>

      {/* 토스트 메시지 */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm z-50 animate-bounce">
          {toast}
        </div>
      )}

      {/* 학급 이름 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">🏫 학급 정보</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="예: 삼향초 5-2"
            className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            onKeyDown={(e) => e.key === 'Enter' && handleSaveClassName()}
          />
          <button
            onClick={handleSaveClassName}
            className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
          >
            저장
          </button>
        </div>
      </section>

      {/* 학생 명단 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">
            👩‍🎓 학생 명단 <span className="text-green-600 text-base font-normal">({data.students.length}명)</span>
          </h2>
          <button
            onClick={() => setShowBulk(!showBulk)}
            className="text-sm text-green-600 font-medium hover:text-green-700"
          >
            {showBulk ? '닫기' : '일괄 등록'}
          </button>
        </div>

        {/* 일괄 등록 */}
        {showBulk && (
          <div className="mb-3 p-3 bg-green-50 rounded-xl">
            <p className="text-xs text-gray-500 mb-2">학생 이름을 한 줄에 하나씩 입력하세요</p>
            <textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={"김민수\n이지은\n박서준"}
              rows={5}
              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 resize-none"
            />
            <button
              onClick={handleBulkAdd}
              className="mt-2 w-full bg-green-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
            >
              일괄 등록
            </button>
          </div>
        )}

        {/* 학생 한 명 추가 */}
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="학생 이름 입력"
            className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            onKeyDown={(e) => e.key === 'Enter' && handleAddStudent()}
          />
          <button
            onClick={handleAddStudent}
            className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
          >
            추가
          </button>
        </div>

        {/* 학생 목록 */}
        {data.students.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p className="text-3xl mb-2">📝</p>
            <p className="text-sm">아직 등록된 학생이 없습니다</p>
            <p className="text-xs text-gray-300 mt-1">위에서 학생을 추가하거나 일괄 등록하세요</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {data.students.map((student, index) => (
              <li key={student.id} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
                <span className="text-xs text-gray-400 w-6 text-center">{index + 1}</span>
                {editingId === student.id ? (
                  <>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 border border-green-400 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(student.id)}
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveEdit(student.id)}
                      className="text-green-600 text-sm font-medium"
                    >
                      확인
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-gray-400 text-sm"
                    >
                      취소
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-gray-700">{student.name}</span>
                    <button
                      onClick={() => startEdit(student)}
                      className="text-gray-400 hover:text-green-600 text-sm"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => handleDeleteStudent(student.id)}
                      className="text-gray-400 hover:text-red-500 text-sm"
                    >
                      삭제
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 데이터 관리 */}
      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">💾 데이터 관리</h2>
        <div className="space-y-2">
          <button
            onClick={handleExport}
            className="w-full bg-blue-50 text-blue-700 py-3 rounded-xl text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            📥 데이터 백업 (JSON 다운로드)
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full bg-blue-50 text-blue-700 py-3 rounded-xl text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            📤 데이터 복원 (JSON 업로드)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
          {showResetConfirm ? (
            <div className="bg-red-50 rounded-xl p-3">
              <p className="text-sm text-red-700 mb-2 font-medium">정말 모든 데이터를 삭제하시겠습니까?</p>
              <p className="text-xs text-red-500 mb-3">학급 정보, 학생 명단, 추첨 기록이 모두 삭제됩니다.</p>
              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 bg-red-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  삭제
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-xl text-sm font-medium hover:bg-gray-300 transition-colors"
                >
                  취소
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full bg-red-50 text-red-600 py-3 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors"
            >
              🗑️ 전체 데이터 초기화
            </button>
          )}
        </div>
      </section>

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
