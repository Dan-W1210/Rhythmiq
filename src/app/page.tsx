"use client";

import React, { useState, useEffect } from 'react';

// カテゴリーと色の定義（マスタ）
const CATEGORIES = [
  { label: '🎓 授業', color: '#6366f1' },       // インディゴ
  { label: '📝 課題・タスク', color: '#ec4899' }, // ピンク
  { label: '☕ 休憩・プライベート', color: '#f59e0b' }, // オレンジ
  { label: '💼 アルバイト', color: '#10b981' },   // グリーン
];

interface ScheduleEvent {
  id: string;
  title: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  categoryLabel: string;
  color: string;
}

interface MonthlySchedule {
  [key: string]: ScheduleEvent[];
}

export default function Home() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  
  const formatDateString = (y: number, m: number, d: number) => {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  const [selectedDate, setSelectedDate] = useState<string>(
    formatDateString(today.getFullYear(), today.getMonth(), today.getDate())
  );

  // --- 💾 1. データ永続化（LocalStorage） ---
  const [scheduleData, setScheduleData] = useState<MonthlySchedule>(() => {
    // 最初にアプリが開いた時、スマホ内に保存されているデータを読み込む
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('rhythmiq_schedules');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    // データがない場合の初期サンプル
    return {
      [`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`]: [
        { id: '1', title: '1限：プログラミング基礎', startHour: 9, startMin: 0, endHour: 10, endMin: 30, categoryLabel: '🎓 授業', color: '#6366f1' },
        { id: '2', title: '2限：デザイン理論', startHour: 10, startMin: 45, endHour: 12, endMin: 15, categoryLabel: '🎓 授業', color: '#6366f1' },
      ]
    };
  });

  // 予定が更新されるたびに、自動でスマホ内（LocalStorage）に保存する
  useEffect(() => {
    localStorage.setItem('rhythmiq_schedules', JSON.stringify(scheduleData));
  }, [scheduleData]);

  // --- ✍️ フォーム状態管理（3. 15分刻み用の選択形式に変更） ---
  const [newTitle, setNewTitle] = useState('');
  const [startHour, setStartHour] = useState('09');
  const [startMin, setStartMin] = useState('00');
  const [endHour, setEndHour] = useState('10');
  const [endMin, setEndMin] = useState('30');
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]); // 初期値：授業
  const [errorMessage, setErrorMessage] = useState('');

  const currentEvents = scheduleData[selectedDate] || [];

  // 2. リアルタイム・バリデーション（逆転防止）
  useEffect(() => {
    const startTotal = Number(startHour) * 60 + Number(startMin);
    const endTotal = Number(endHour) * 60 + Number(endMin);

    if (endTotal <= startTotal) {
      setErrorMessage('⚠️ 終了時刻を開始時刻より後にしてください');
    } else {
      setErrorMessage('');
    }
  }, [startHour, startMin, endHour, endMin]);

  // --- 🕒 円グラフ（conic-gradient）用ロジック ---
  const timeToPercentage = (hour: number, min: number) => {
    return ((hour * 60 + min) / (24 * 60)) * 100;
  };

  let gradientStyles = '';
  const sortedEvents = [...currentEvents].sort((a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin));
  let lastPercentage = 0;
  const gradientParts: string[] = [];

  sortedEvents.forEach((event) => {
    const startPercent = timeToPercentage(event.startHour, event.startMin);
    const endPercent = timeToPercentage(event.endHour, event.endMin);

    if (startPercent > lastPercentage) {
      gradientParts.push(`#0f172a ${lastPercentage}% ${startPercent}%`);
    }
    gradientParts.push(`${event.color} ${startPercent}% ${endPercent}%`);
    lastPercentage = endPercent;
  });

  if (lastPercentage < 100) {
    gradientParts.push(`#0f172a ${lastPercentage}% 100%`);
  }
  gradientStyles = gradientParts.length > 0 ? gradientParts.join(', ') : '#0f172a';

  // --- 📅 カレンダー計算 ---
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfWeek = getFirstDayOfMonth(currentYear, currentMonth);

  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarCells.push(i);

  // 予定の追加
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || errorMessage) return;

    const newEvent: ScheduleEvent = {
      id: Date.now().toString(),
      title: newTitle,
      startHour: Number(startHour),
      startMin: Number(startMin),
      endHour: Number(endHour),
      endMin: Number(endMin),
      categoryLabel: selectedCategory.label,
      color: selectedCategory.color,
    };

    setScheduleData(prev => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] || []), newEvent]
    }));

    setNewTitle('');
  };

  // --- 🗑️ 4. 予定の削除機能 ---
  const handleDeleteEvent = (eventId: string) => {
    setScheduleData(prev => ({
      ...prev,
      [selectedDate]: prev[selectedDate].filter(event => event.id !== eventId)
    }));
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-4 pb-48 font-sans antialiased select-none">
      
      <header className="text-center py-2 flex-none">
        <h1 className="text-2xl font-black tracking-wider text-indigo-400">Rhythmiq</h1>
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">v2.1 Full-Featured</p>
      </header>

      {/* カレンダー */}
      <section className="mt-2 bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl flex-none">
        <div className="flex justify-between items-center mb-2 px-1">
          <button onClick={() => currentMonth === 0 ? (setCurrentMonth(11), setCurrentYear(currentYear - 1)) : setCurrentMonth(currentMonth - 1)} className="text-slate-400 hover:text-white p-1">◀</button>
          <h2 className="text-xs font-bold font-mono tracking-wider text-indigo-300">{currentYear}年 {currentMonth + 1}月</h2>
          <button onClick={() => currentMonth === 11 ? (setCurrentMonth(0), setCurrentYear(currentYear + 1)) : setCurrentMonth(currentMonth + 1)} className="text-slate-400 hover:text-white p-1">▶</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 mb-1">
          {['日', '月', '火', '水', '木', '金', '土'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {calendarCells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />;
            const cellDateKey = formatDateString(currentYear, currentMonth, day);
            const isSelected = selectedDate === cellDateKey;
            const hasSchedule = scheduleData[cellDateKey] && scheduleData[cellDateKey].length > 0;
            return (
              <button
                key={`day-${day}`}
                onClick={() => setSelectedDate(cellDateKey)}
                className={`relative py-1.5 text-xs font-bold rounded-lg transition-all flex flex-col items-center justify-center ${isSelected ? 'bg-indigo-600 text-white font-black scale-105' : 'text-slate-300 hover:bg-slate-800/50'}`}
              >
                <span>{day}</span>
                {hasSchedule && <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-rose-500'}`} />}
              </button>
            );
          })}
        </div>
      </section>

      {/* 24時間グラフ */}
      <section className="flex justify-center my-4 flex-none">
        <div className="relative w-40 h-40 rounded-full shadow-lg border border-slate-800 flex items-center justify-center" style={{ background: `conic-gradient(${gradientStyles})` }}>
          <div className="absolute w-26 h-26 bg-slate-950 rounded-full flex flex-col items-center justify-center border border-slate-800 text-center">
            <span className="text-[12px] font-black text-indigo-300">{selectedDate.split('-')[2]}日</span>
            <span className="text-[9px] text-slate-500 font-bold mt-0.5">{currentEvents.length}件の予定</span>
          </div>
        </div>
      </section>

      {/* タイムライン一覧 ＆ 削除機能 */}
      <section className="flex-1 space-y-2 overflow-y-auto px-1 max-h-[180px]">
        {sortedEvents.map((event) => (
          <div key={event.id} className="flex items-center justify-between bg-slate-900 border border-slate-800 p-2 rounded-xl shadow-sm">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-1 h-7 rounded-full flex-none" style={{ backgroundColor: event.color }} />
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-200 truncate">{event.title}</h3>
                <p className="text-[9px] font-mono text-slate-500">
                  {String(event.startHour).padStart(2, '0')}:{String(event.startMin).padStart(2, '0')} - {String(event.endHour).padStart(2, '0')}:{String(event.endMin).padStart(2, '0')} <span className="ml-1 opacity-70">({event.categoryLabel})</span>
                </p>
              </div>
            </div>
            {/* 🗑️ 削除ボタン */}
            <button 
              onClick={() => handleDeleteEvent(event.id)}
              className="text-slate-600 hover:text-rose-400 text-[11px] font-bold px-2 py-1 transition-colors"
            >
              削除
            </button>
          </div>
        ))}
      </section>

      {/* フォームエリア */}
      <section className="fixed bottom-0 left-0 right-0 p-3 bg-slate-950/95 backdrop-blur-md border-t border-slate-900 flex-none z-50">
        <form onSubmit={handleAddEvent} className="max-w-md mx-auto space-y-2">
          
          {errorMessage && <p className="text-[10px] text-rose-400 font-bold bg-rose-950/30 border border-rose-900/40 p-1 rounded text-center">{errorMessage}</p>}

          {/* 🕒 15分刻みサポートセレクトボックス */}
          <div className="grid grid-cols-5 gap-1 text-center bg-slate-900/80 p-1 rounded-xl border border-slate-800">
            {/* 開始時 */}
            <select value={startHour} onChange={e => setStartHour(e.target.value)} className="bg-transparent text-sm text-center font-mono focus:outline-none text-white">
              {Array.from({length: 24}, (_, i) => String(i).padStart(2, '0')).map(h => <option key={`sh-${h}`} value={h} className="bg-slate-900">{h}時</option>)}
            </select>
            {/* 開始分 */}
            <select value={startMin} onChange={e => setStartMin(e.target.value)} className="bg-transparent text-sm text-center font-mono focus:outline-none text-white">
              {['00', '15', '30', '45'].map(m => <option key={`sm-${m}`} value={m} className="bg-slate-900">{m}分</option>)}
            </select>
            <span className="text-slate-600 text-xs my-auto font-bold">〜</span>
            {/* 終了時 */}
            <select value={endHour} onChange={e => setEndHour(e.target.value)} className="bg-transparent text-sm text-center font-mono focus:outline-none text-white">
              {Array.from({length: 24}, (_, i) => String(i).padStart(2, '0')).map(h => <option key={`eh-${h}`} value={h} className="bg-slate-900">{h}時</option>)}
            </select>
            {/* 終了分 */}
            <select value={endMin} onChange={e => setEndMin(e.target.value)} className="bg-transparent text-sm text-center font-mono focus:outline-none text-white">
              {['00', '15', '30', '45'].map(m => <option key={`em-${m}`} value={m} className="bg-slate-900">{m}分</option>)}
            </select>
          </div>

          {/* 🎨 カテゴリー＆カラーラベル切り替え */}
          <div className="flex gap-1 overflow-x-auto py-1 scrollbar-none">
            {CATEGORIES.map(cat => (
              <button
                type="button"
                key={cat.label}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-1 text-[10px] font-bold rounded-full border whitespace-nowrap transition-all ${selectedCategory.label === cat.label ? 'bg-slate-800 border-indigo-500 text-white scale-105' : 'bg-slate-900/40 border-slate-800 text-slate-400'}`}
              >
                <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: cat.color }} />
                {cat.label.split(' ')[1] || cat.label}
              </button>
            ))}
          </div>

          {/* 予定名入力 */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="予定を入力..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-lg p-2 text-base text-white focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!!errorMessage}
              className={`font-bold px-4 rounded-lg text-xs transition-all flex-none ${errorMessage ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
            >
              追加
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}