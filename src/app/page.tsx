"use client";

import React, { useState, useEffect, TouchEvent } from "react";

// 型定義
interface ScheduleItem {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  category: string;
  isAllDay: boolean;
}

interface FinanceItem {
  id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  memo: string;
}

interface DailyData {
  schedules: ScheduleItem[];
  finances: FinanceItem[];
}

interface MonthlyData {
  [dateStr: string]: DailyData;
}

const CATEGORIES = [
  { id: "class", name: "授業", color: "#3b82f6", bgClass: "bg-blue-500/10 border-blue-500/30" },
  { id: "task", name: "課題", color: "#a855f7", bgClass: "bg-purple-500/10 border-purple-500/30" },
  { id: "job", name: "バイト", color: "#10b981", bgClass: "bg-emerald-500/10 border-emerald-500/30" },
  { id: "private", name: "プライベート", color: "#f59e0b", bgClass: "bg-amber-500/10 border-amber-500/30" },
];

const FINANCE_CATEGORIES = {
  income: ["給与", "お小遣い", "その他収入"],
  expense: ["食費", "交通費", "日用品", "娯楽費", "美容・衣服", "その他支出"],
};

const FINANCE_COLOR_MAP: { [key: string]: string } = {
  "給与": "#10b981", "お小遣い": "#34d399", "その他収入": "#059669",
  "食費": "#f43f5e", "交通費": "#fb7185", "日用品": "#fda4af",
  "娯楽費": "#f59e0b", "美容・衣服": "#ec4899", "その他支出": "#e2e8f0"
};

const DAYS_IN_MONTH: { [key: number]: number } = { 4: 30, 5: 31, 6: 30 };
const MONTH_BLANKS: { [key: number]: number } = { 4: 3, 5: 5, 6: 1 }; 

export default function Home() {
  const [currentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(5);
  const [selectedDate, setSelectedDate] = useState<number>(29);
  
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [activeMode, setActiveMode] = useState<"schedule" | "finance">("schedule");
  const [monthlyData, setMonthlyData] = useState<MonthlyData>({});
  
  // スワイプ検知用
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // ピュアCSSアニメーション用のフェード状態
  const [isFading, setIsFading] = useState<boolean>(false);

  // ポップアップ（モーダル）の開閉状態
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // フォーム用
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:30");
  const [selectedCategory, setSelectedCategory] = useState("class");
  const [isAllDay, setIsAllDay] = useState(false);

  // 収支用
  const [financeType, setFinanceType] = useState<"income" | "expense">("expense");
  const [financeCategory, setFinanceCategory] = useState("食費");
  const [amount, setAmount] = useState("");
  const [financeMemo, setFinanceMemo] = useState("");

  const dateKey = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`;

  useEffect(() => {
    const saved = localStorage.getItem("rhythmiq_monthly_data");
    if (saved) {
      try { setMonthlyData(JSON.parse(saved)); } catch (e) { console.error(e); }
    }
  }, []);

  const saveData = (newData: MonthlyData) => {
    setMonthlyData(newData);
    localStorage.setItem("rhythmiq_monthly_data", JSON.stringify(newData));
  };

  const currentDayData = monthlyData[dateKey] || { schedules: [], finances: [] };

  // 標準CSSトランジションを確実に効かせるためのトリガー関数
  const triggerDateChange = (newMonth: number, newDay: number) => {
    setIsFading(true); // 一瞬透明にする
    setTimeout(() => {
      setCurrentMonth(newMonth);
      setSelectedDate(newDay);
      setIsFading(false); // 鮮やかにフェードインさせる
    }, 120); // 暗転の隙間
  };

  // --- スワイプ処理（月またぎ完全対応） ---
  const minSwipeDistance = 50;

  const onTouchStart = (e: TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    const maxDaysInCurrentMonth = DAYS_IN_MONTH[currentMonth];

    if (isLeftSwipe) {
      if (selectedDate < maxDaysInCurrentMonth) {
        triggerDateChange(currentMonth, selectedDate + 1);
      } else if (currentMonth < 6) {
        triggerDateChange(currentMonth + 1, 1);
      }
    } else if (isRightSwipe) {
      if (selectedDate > 1) {
        triggerDateChange(currentMonth, selectedDate - 1);
      } else if (currentMonth > 4) {
        const prevMonth = currentMonth - 1;
        triggerDateChange(prevMonth, DAYS_IN_MONTH[prevMonth]);
      }
    }
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newItem: ScheduleItem = {
      id: crypto.randomUUID(),
      title,
      startTime: isAllDay ? "00:00" : startTime,
      endTime: isAllDay ? "24:00" : endTime,
      category: selectedCategory,
      isAllDay,
    };

    const updatedDay = {
      ...currentDayData,
      schedules: [...currentDayData.schedules, newItem].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    };

    saveData({ ...monthlyData, [dateKey]: updatedDay });
    setTitle("");
    setIsAllDay(false);
    setIsModalOpen(false);
  };

  const handleDeleteSchedule = (id: string) => {
    const updatedDay = {
      ...currentDayData,
      schedules: currentDayData.schedules.filter((item) => item.id !== id),
    };
    saveData({ ...monthlyData, [dateKey]: updatedDay });
  };

  const handleAddFinance = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseInt(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    const newItem: FinanceItem = {
      id: crypto.randomUUID(),
      type: financeType,
      category: financeCategory,
      amount: parsedAmount,
      memo: financeMemo,
    };

    const updatedDay = {
      ...currentDayData,
      finances: [...currentDayData.finances, newItem],
    };

    saveData({ ...monthlyData, [dateKey]: updatedDay });
    setAmount("");
    setFinanceMemo("");
    setIsModalOpen(false);
  };

  const handleDeleteFinance = (id: string) => {
    const updatedDay = {
      ...currentDayData,
      finances: currentDayData.finances.filter((item) => item.id !== id),
    };
    saveData({ ...monthlyData, [dateKey]: updatedDay });
  };

  const getDayFinanceDetails = (monthNum: number, dayNum: number) => {
    const key = `2026-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const dayData = monthlyData[key];
    if (!dayData || !dayData.finances.length) return { income: 0, expense: 0 };

    let income = 0;
    let expense = 0;
    dayData.finances.forEach((f) => {
      if (f.type === "income") income += f.amount;
      else expense += f.amount;
    });
    return { income, expense };
  };

  const generatePieGradient = () => {
    const sorted = [...currentDayData.schedules].filter(s => !s.isAllDay);
    if (sorted.length === 0) return "conic-gradient(#1e293b 0% 100%)";

    let gradientParts: string[] = [];
    let lastMinutes = 0;

    sorted.forEach((item) => {
      const [sh, sm] = item.startTime.split(":").map(Number);
      const [eh, em] = item.endTime.split(":").map(Number);
      const start = sh * 60 + sm;
      const end = eh * 60 + em;
      const catInfo = CATEGORIES.find((c) => c.id === item.category);
      const color = catInfo ? catInfo.color : "#3b82f6";

      if (start > lastMinutes) {
        gradientParts.push(`#1e293b ${(lastMinutes / 1440) * 100}% ${(start / 1440) * 100}%`);
      }
      gradientParts.push(`${color} ${(start / 1440) * 100}% ${(end / 1440) * 100}%`);
      lastMinutes = end;
    });

    if (lastMinutes < 1440) {
      gradientParts.push(`#1e293b ${(lastMinutes / 1440) * 100}% 100%`);
    }

    return `conic-gradient(${gradientParts.join(", ")})`;
  };

  const getFinanceChartData = () => {
    let totalIncome = 0;
    let totalExpense = 0;
    const categoryTotals: { [key: string]: number } = {};

    currentDayData.finances.forEach((item) => {
      if (item.type === "income") {
        totalIncome += item.amount;
      } else {
        totalExpense += item.amount;
        categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
      }
    });

    const sortedExpenses = Object.keys(categoryTotals).map((cat) => ({
      category: cat,
      amount: categoryTotals[cat],
      color: FINANCE_COLOR_MAP[cat] || "#94a3b8",
    })).sort((a, b) => b.amount - a.amount);

    return { totalIncome, totalExpense, sortedExpenses };
  };

  const { totalIncome, totalExpense, sortedExpenses } = getFinanceChartData();
  const maxExpenseItem = sortedExpenses[0]?.amount || 1;

  const timeOptions = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      timeOptions.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }

  const calendarDays = (() => {
    const blanks = MONTH_BLANKS[currentMonth] || 0;
    const totalDays = DAYS_IN_MONTH[currentMonth] || 31;
    const daysArr = [];
    for (let i = 0; i < blanks; i++) daysArr.push(null);
    for (let d = 1; d <= totalDays; d++) daysArr.push(d);
    return daysArr;
  })();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 antialiased flex flex-col justify-between select-none">
      
      {/* 1. 上部エリア：モードタブ */}
      <div>
        <div className="flex flex-col items-center mb-3 pt-6">
          <h1 className="text-[9px] font-bold text-slate-600 tracking-widest uppercase">Rhythmiq v3.6</h1>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 mb-2">
          <button
            type="button"
            onClick={() => setActiveMode("schedule")}
            className={activeMode === "schedule" ? "py-2 text-xs font-bold rounded-lg bg-blue-600 text-white shadow-md" : "py-2 text-xs font-bold rounded-lg text-slate-400"}
          >
            🕒 スケジュール
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("finance")}
            className={activeMode === "finance" ? "py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white shadow-md" : "py-2 text-xs font-bold rounded-lg text-slate-400"}
          >
            💰 収支管理
          </button>
        </div>

        {/* カレンダー（ドロップダウン） */}
        {isCalendarOpen && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 mb-2 shadow-2xl transition-all duration-200">
            <div className="flex justify-between items-center px-2 mb-2">
              <button type="button" onClick={() => currentMonth > 4 && triggerDateChange(currentMonth - 1, 1)} className="text-xs text-blue-400 font-bold px-2">◀</button>
              <span className="text-xs font-bold text-slate-300">{currentYear}年 {currentMonth}月</span>
              <button type="button" onClick={() => currentMonth < 6 && triggerDateChange(currentMonth + 1, 1)} className="text-xs text-blue-400 font-bold px-2">▶</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 mb-1">
              <div>日</div><div>月</div><div>火</div><div>水</div><div>木</div><div>金</div><div>土</div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} className="h-9" />;
                const isSelected = day === selectedDate;
                const { income, expense } = getDayFinanceDetails(currentMonth, day);

                return (
                  <button
                    key={`day-${day}`}
                    type="button"
                    onClick={() => {
                      triggerDateChange(currentMonth, day);
                      setIsCalendarOpen(false);
                    }}
                    className={isSelected 
                      ? "h-9 flex flex-col justify-between items-center pt-1 pb-0.5 rounded-xl bg-blue-600 text-white font-bold shadow-lg" 
                      : "h-9 flex flex-col justify-between items-center pt-1 pb-0.5 rounded-xl bg-slate-800/40 text-slate-300 hover:bg-slate-800"
                    }
                  >
                    <span className="text-xs">{day}</span>
                    <div className="w-full flex flex-col justify-end text-[6px] leading-tight scale-90 origin-bottom">
                      {income > 0 && <span className="text-emerald-400 font-semibold block truncate">+{income}</span>}
                      {expense > 0 && <span className="text-rose-400 font-semibold block truncate">-{expense}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. 中部エリア：【完全独立描画のグラフ特等席】 */}
      <div 
        className="flex-1 flex items-center justify-center bg-slate-950 w-full touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* グラフの形状を完全に保護する固定サイズコンテナ ＆ ピュアCSS超スムーズアニメーション */}
        <div className={`w-full max-w-sm h-[230px] flex items-center justify-center transition-all duration-150 ease-out ${isFading ? "opacity-0 scale-95 blur-[2px]" : "opacity-100 scale-100 blur-0"}`}>
          
          {activeMode === "schedule" ? (
            /* 【スケジュール】円グラフ (独立配置) */
            <div className="relative w-48 h-48 rounded-full flex items-center justify-center shadow-2xl" style={{ background: generatePieGradient() }}>
              <div className="absolute w-36 h-36 bg-slate-950 rounded-full flex flex-col items-center justify-center shadow-xl">
                <span className="text-2xl font-black text-slate-200 tracking-wide">{selectedDate}</span>
                <span className="text-[9px] text-slate-500 font-bold tracking-widest mt-1 uppercase">
                  {currentDayData.schedules.length} Events
                </span>
              </div>
            </div>
          ) : (
            /* 【収支管理】バーチャート (独立配置) */
            <div className="w-full space-y-3 px-2">
              <div className="grid grid-cols-2 gap-4 bg-slate-900/40 p-3 rounded-2xl border border-slate-800/50">
                <div>
                  <span className="text-[9px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wider">TOTAL INCOME</span>
                  <span className="text-sm font-black text-emerald-400">¥{totalIncome.toLocaleString()}</span>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
                    <div className="bg-emerald-400 h-full rounded-full transition-all duration-500" style={{ width: `${totalIncome > 0 ? Math.min(100, (totalIncome / (totalIncome + totalExpense || 1)) * 100) : 0}%` }} />
                  </div>
                </div>
                <div className="border-l border-slate-800/80 pl-4">
                  <span className="text-[9px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wider">TOTAL EXPENSE</span>
                  <span className="text-sm font-black text-rose-400">¥{totalExpense.toLocaleString()}</span>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
                    <div className="bg-rose-400 h-full rounded-full transition-all duration-500" style={{ width: `${totalExpense > 0 ? Math.min(100, (totalExpense / (totalIncome + totalExpense || 1)) * 100) : 0}%` }} />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/20 p-3 rounded-2xl space-y-2 max-h-[120px] overflow-y-auto">
                {sortedExpenses.length === 0 ? (
                  <p className="text-[11px] text-slate-600 italic text-center py-6">この日の支出はありません</p>
                ) : (
                  sortedExpenses.map((item) => {
                    const percentage = Math.max(5, (item.amount / maxExpenseItem) * 100);
                    return (
                      <div key={item.category} className="space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-bold">
                          <span className="text-slate-300">{item.category}</span>
                          <span className="text-slate-400">¥{item.amount.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percentage}%`, backgroundColor: item.color }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* 3. 【動線の最適化】スケジュール入力欄（下部カード）の「すぐ上」に寄せた日付バッジ */}
      <div className="w-full flex justify-center mb-2">
        <button
          type="button"
          onClick={() => setIsCalendarOpen(!isCalendarOpen)}
          className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-900 border border-slate-800/80 text-slate-200 hover:text-white transition-all active:scale-95 shadow-xl"
        >
          <span className="text-[11px] font-medium tracking-wide text-slate-400">{currentYear}年{currentMonth}月</span>
          <span className="text-xs font-black text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
            {selectedDate}日
          </span>
          <span className="text-[9px] text-slate-500">{isCalendarOpen ? "▲" : "▼"}</span>
        </button>
      </div>

      {/* 4. 下部エリア：スケジュール・収支一覧カード */}
      <div className="h-[32vh] bg-slate-900 border border-slate-800/60 rounded-3xl p-4 shadow-2xl flex flex-col justify-between overflow-hidden">
        
        {/* 一覧のヘッダー */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
            {activeMode === "schedule" ? `📋 ${currentMonth}/${selectedDate} のスケジュール` : `💵 ${currentMonth}/${selectedDate} の収支内訳`}
          </h3>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center text-lg font-bold shadow-lg active:scale-90 transition-transform"
          >
            ＋
          </button>
        </div>

        {/* リストスクロールエリア */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {activeMode === "schedule" ? (
            currentDayData.schedules.length === 0 ? (
              <p className="text-xs text-slate-600 italic text-center py-8">予定はありません</p>
            ) : (
              currentDayData.schedules.map((item) => {
                const cat = CATEGORIES.find(c => c.id === item.category);
                return (
                  <div key={item.id} className={`flex items-center justify-between p-2.5 rounded-xl border ${cat ? cat.bgClass : "bg-slate-800/40 border-slate-700"}`}>
                    <span className="text-xs font-medium text-slate-200 truncate flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                        {item.isAllDay ? "終日" : item.startTime}
                      </span>
                      {item.title}
                    </span>
                    <button type="button" onClick={() => handleDeleteSchedule(item.id)} className="text-[10px] font-bold text-rose-400 px-2 py-1">消去</button>
                  </div>
                );
              })
            )
          ) : (
            currentDayData.finances.length === 0 ? (
              <p className="text-xs text-slate-600 italic text-center py-8">収支データはありません</p>
            ) : (
              currentDayData.finances.map((item) => (
                <div key={item.id} className={`flex items-center justify-between p-2.5 rounded-xl border bg-slate-800/20 ${item.type === "income" ? "border-emerald-500/20" : "border-rose-500/20"}`}>
                  <span className="text-xs font-medium text-slate-200 truncate">
                    <span className={item.type === "income" ? "text-emerald-400 font-bold mr-1.5" : "text-rose-400 font-bold mr-1.5"}>
                      [{item.category}]
                    </span> 
                    ¥{item.amount.toLocaleString()} <span className="text-[10px] text-slate-500 ml-1">{item.memo && `(${item.memo})`}</span>
                  </span>
                  <button type="button" onClick={() => handleDeleteFinance(item.id)} className="text-[10px] font-bold text-rose-400 px-2 py-1">消去</button>
                </div>
              ))
            )
          )}
        </div>
      </div>

      {/* 📥 ポップアップ（モーダル）入力ダイアログ */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-opacity duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-slate-100">
            
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-xs font-bold text-slate-400 tracking-wider">
                {activeMode === "schedule" ? `${currentMonth}/${selectedDate} NEW EVENT` : `${currentMonth}/${selectedDate} TRANSACTION`}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-slate-300 text-xs font-bold px-2 py-1">
                キャンセル
              </button>
            </div>

            {activeMode === "schedule" ? (
              <form onSubmit={handleAddSchedule} className="space-y-4">
                <div className="grid grid-cols-3 gap-2 items-center">
                  <div className="col-span-2">
                    <input
                      type="text"
                      placeholder="イベント名を入力..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-slate-700"
                      autoFocus
                    />
                  </div>
                  <div className="flex justify-between bg-slate-950 p-1 rounded-xl border border-slate-800 h-[38px] items-center">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={selectedCategory === cat.id ? "w-4 h-4 rounded-full ring-2 ring-white scale-110" : "w-4 h-4 rounded-full opacity-40"}
                        style={{ backgroundColor: cat.color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/40">
                  <input
                    type="checkbox"
                    id="allDayCheck"
                    checked={isAllDay}
                    onChange={(e) => setIsAllDay(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-950 text-blue-600 w-4 h-4"
                  />
                  <label htmlFor="allDayCheck" className="text-xs text-slate-400 font-bold cursor-pointer select-none">
                    終日イベントにする
                  </label>
                </div>

                {!isAllDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
                      <span className="text-[10px] font-bold text-slate-500">開始</span>
                      <select value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-transparent text-xs text-slate-200 focus:outline-none">
                        {timeOptions.map(t => <option key={`start-${t}`} value={t} className="bg-slate-900">{t}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
                      <span className="text-[10px] font-bold text-slate-500">終了</span>
                      <select value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-transparent text-xs text-slate-200 focus:outline-none">
                        {timeOptions.map(t => <option key={`end-${t}`} value={t} className="bg-slate-900">{t}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl text-xs shadow-lg">
                  スケジュールを追加
                </button>
              </form>
            ) : (
              <form onSubmit={handleAddFinance} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => { setFinanceType("expense"); setFinanceCategory(FINANCE_CATEGORIES.expense[0]); }}
                    className={financeType === "expense" ? "py-2 text-xs font-bold rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30" : "py-2 text-xs font-bold rounded-lg text-slate-500"}
                  >
                    💸 支出を記録
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFinanceType("income"); setFinanceCategory(FINANCE_CATEGORIES.income[0]); }}
                    className={financeType === "income" ? "py-2 text-xs font-bold rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "py-2 text-xs font-bold rounded-lg text-slate-500"}
                  >
                    💰 収入を記録
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">金額 (円)</span>
                    <input
                      type="number"
                      placeholder="1000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-transparent text-xs text-slate-200 focus:outline-none pt-0.5"
                      autoFocus
                    />
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">分類</span>
                    <select value={financeCategory} onChange={(e) => setFinanceCategory(e.target.value)} className="w-full bg-transparent text-xs text-slate-200 focus:outline-none pt-0.5">
                      {financeType === "expense" 
                        ? FINANCE_CATEGORIES.expense.map(c => <option key={c} value={c} className="bg-slate-900">{c}</option>)
                        : FINANCE_CATEGORIES.income.map(c => <option key={c} value={c} className="bg-slate-900">{c}</option>)
                      }
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="メモ（コンビニ、お弁当など）..."
                  value={financeMemo}
                  onChange={(e) => setFinanceMemo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
                />

                <button 
                  type="submit" 
                  className={financeType === "expense" ? "w-full font-bold py-3 rounded-xl text-xs text-white bg-rose-600" : "w-full font-bold py-3 rounded-xl text-xs text-white bg-emerald-600"}
                >
                  {financeType === "expense" ? "支出を追加" : "収入を追加"}
                </button>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}