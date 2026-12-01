import { useId, useRef } from 'react';

// 업데이트 소식 (최신순)
const UPDATES = [
  {
    version: 'v1.3',
    date: '2026-12-02',
    items: [
      '첫 화면에 마지막 업데이트 날짜를 표시해요.',
      '업데이트 내역 창을 키보드로 열고 닫을 수 있어요.',
      '앱이 사용하는 라이브러리의 보안을 보완했어요.',
    ],
  },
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
  const dialog = useRef(null);
  const titleId = useId();
  const latest = UPDATES[0];

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
        className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 transition-colors hover:bg-green-100"
      >
        업데이트 내역 · <time dateTime={latest.date}>{latest.date.replaceAll('-', '.')}</time>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto max-h-[80dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/40"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id={titleId} className="text-lg font-bold text-green-700">업데이트 내역</h2>
            <form method="dialog">
              <button aria-label="업데이트 내역 닫기" className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200">✕</button>
            </form>
          </div>
          <div className="space-y-4">
            {UPDATES.map(({ version, date, items }) => (
              <section key={version}>
                <h3 className="mb-2 flex items-baseline gap-2 text-sm font-bold text-green-700">
                  {version} <time dateTime={date} className="text-xs font-normal text-gray-600">{date.replaceAll('-', '.')}</time>
                </h3>
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-gray-700">
                  {items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
