const STORAGE_KEY = 'ddukddak-farm';

function getDefaultData() {
  return {
    classInfo: {
      name: '',
      createdAt: new Date().toISOString(),
    },
    students: [],
    crops: [
      { id: 'c1', name: '가지', emoji: '🍆' },
      { id: 'c2', name: '방울토마토', emoji: '🍅' },
      { id: 'c3', name: '오이', emoji: '🥒' },
      { id: 'c4', name: '오이고추', emoji: '🫑' },
    ],
    history: [],
  };
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getOrCreateData() {
  const data = loadData();
  if (data) return data;
  const defaultData = getDefaultData();
  saveData(defaultData);
  return defaultData;
}

export function clearData() {
  localStorage.removeItem(STORAGE_KEY);
}

export function exportData() {
  const data = loadData();
  if (!data) return null;
  return JSON.stringify(data, null, 2);
}

export function importData(jsonString) {
  const data = JSON.parse(jsonString);
  if (!data.classInfo || !data.students || !data.crops) {
    throw new Error('올바른 뚝딱텃밭 데이터 형식이 아닙니다.');
  }
  saveData(data);
  return data;
}

let idCounter = Date.now();
export function generateId(prefix = 's') {
  return `${prefix}${idCounter++}`;
}
