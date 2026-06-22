import { useState } from 'react';
import { getOrCreateData, saveData, generateId } from '../utils/storage';

const EMOJI_LIST = [
  '🍆', '🍅', '🥒', '🫑', '🌽', '🥕', '🥬', '🥦', '🌶️', '🧄',
  '🧅', '🥔', '🍠', '🍓', '🫐', '🍇', '🍈', '🍉', '🍊', '🍋',
  '🍌', '🍍', '🥭', '🍎', '🍐', '🍑', '🍒', '🥝', '🥜', '🌻',
  '🌿', '🍀', '🌾', '🌱', '🪴', '🥗', '🫛', '🫘', '🥑', '🍄',
];

export default function Crops() {
  const [data, setData] = useState(() => getOrCreateData());
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('🌱');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(null); // 'add' | 'edit' | null
  const [toast, setToast] = useState('');

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function persist(newData) {
    saveData(newData);
    setData({ ...newData });
  }

  function handleAdd() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const newCrop = { id: generateId('c'), name: trimmed, emoji: newEmoji };
    const newData = { ...data, crops: [...data.crops, newCrop] };
    persist(newData);
    setNewName('');
    setNewEmoji('🌱');
    setShowAdd(false);
    showToast(`${newEmoji} ${trimmed} 추가됨`);
  }

  function handleDelete(id) {
    const crop = data.crops.find((c) => c.id === id);
    const newData = { ...data, crops: data.crops.filter((c) => c.id !== id) };
    persist(newData);
    showToast(`${crop.emoji} ${crop.name} 삭제됨`);
  }

  function startEdit(crop) {
    setEditingId(crop.id);
    setEditName(crop.name);
    setEditEmoji(crop.emoji);
    setShowEmojiPicker(null);
  }

  function handleSaveEdit(id) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const newData = {
      ...data,
      crops: data.crops.map((c) =>
        c.id === id ? { ...c, name: trimmed, emoji: editEmoji } : c
      ),
    };
    persist(newData);
    setEditingId(null);
    setShowEmojiPicker(null);
  }

  function EmojiGrid({ selected, onSelect }) {
    return (
      <div className="grid grid-cols-8 gap-1 p-2 bg-gray-50 rounded-xl mt-2">
        {EMOJI_LIST.map((emoji) => (
          <button
            key={emoji}
            onClick={() => onSelect(emoji)}
            className={`text-2xl p-1 rounded-lg transition-colors ${
              selected === emoji ? 'bg-green-200 ring-2 ring-green-500' : 'hover:bg-gray-200'
            }`}
          >
            {emoji}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold text-center mb-6 text-green-700">🌱 작물 관리</h1>

      {/* 토스트 */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm z-50 animate-bounce">
          {toast}
        </div>
      )}

      {/* 작물 추가 버튼 */}
      {!showAdd && (
        <button
          onClick={() => { setShowAdd(true); setShowEmojiPicker(null); }}
          className="w-full bg-green-600 text-white py-3 rounded-2xl text-sm font-medium hover:bg-green-700 transition-colors mb-4"
        >
          + 작물 추가
        </button>
      )}

      {/* 작물 추가 폼 */}
      {showAdd && (
        <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h2 className="text-base font-semibold text-gray-800 mb-3">새 작물 추가</h2>
          <div className="flex gap-2 items-center mb-2">
            <button
              onClick={() => setShowEmojiPicker(showEmojiPicker === 'add' ? null : 'add')}
              className="text-3xl p-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
            >
              {newEmoji}
            </button>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="작물 이름 입력"
              className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
          </div>
          {showEmojiPicker === 'add' && (
            <EmojiGrid selected={newEmoji} onSelect={(e) => { setNewEmoji(e); setShowEmojiPicker(null); }} />
          )}
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleAdd}
              className="flex-1 bg-green-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
            >
              추가
            </button>
            <button
              onClick={() => { setShowAdd(false); setShowEmojiPicker(null); }}
              className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-xl text-sm font-medium hover:bg-gray-300 transition-colors"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 작물 목록 */}
      {data.crops.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🌾</p>
          <p className="text-sm">등록된 작물이 없습니다</p>
          <p className="text-xs text-gray-300 mt-1">위에서 작물을 추가해보세요</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {data.crops.map((crop) => (
            <li key={crop.id} className="bg-white rounded-2xl shadow-sm p-4">
              {editingId === crop.id ? (
                <>
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => setShowEmojiPicker(showEmojiPicker === 'edit' ? null : 'edit')}
                      className="text-3xl p-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
                    >
                      {editEmoji}
                    </button>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 border border-green-400 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(crop.id)}
                      autoFocus
                    />
                  </div>
                  {showEmojiPicker === 'edit' && (
                    <EmojiGrid selected={editEmoji} onSelect={(e) => { setEditEmoji(e); setShowEmojiPicker(null); }} />
                  )}
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleSaveEdit(crop.id)}
                      className="flex-1 bg-green-600 text-white py-2 rounded-xl text-sm font-medium"
                    >
                      확인
                    </button>
                    <button
                      onClick={() => { setEditingId(null); setShowEmojiPicker(null); }}
                      className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-xl text-sm font-medium"
                    >
                      취소
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{crop.emoji}</span>
                  <span className="flex-1 text-base font-medium text-gray-700">{crop.name}</span>
                  <button
                    onClick={() => startEdit(crop)}
                    className="text-gray-400 hover:text-green-600 text-sm px-2 py-1"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => handleDelete(crop.id)}
                    className="text-gray-400 hover:text-red-500 text-sm px-2 py-1"
                  >
                    삭제
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* 푸터 */}
      <footer className="text-center py-6 mt-4">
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
