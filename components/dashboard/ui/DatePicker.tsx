import React, { useState, useRef, useEffect } from 'react';

interface DatePickerProps {
  label: string;
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
}

const DatePicker: React.FC<DatePickerProps> = ({ label, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [displayDate, setDisplayDate] = useState(value ? new Date(value + 'T00:00:00') : new Date());
  const ref = useRef<HTMLDivElement>(null);
  const daysOfWeek = ['S','M','T','W','T','F','S'];

  useEffect(() => { setDisplayDate(value ? new Date(value + 'T00:00:00') : new Date()); }, [value]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const handleMonth = (off: number) => setDisplayDate(prev => new Date(prev.getFullYear(), prev.getMonth() + off, 1));
  const selectDay = (d: number) => { const nd = new Date(displayDate.getFullYear(), displayDate.getMonth(), d); onChange(nd.toISOString().split('T')[0]); setIsOpen(false); };

  const render = () => {
    const y = displayDate.getFullYear();
    const m = displayDate.getMonth();
    const first = new Date(y, m, 1);
    const start = new Date(first); start.setDate(first.getDate() - first.getDay());
    const end = new Date(y, m + 1, 0); const endFill = new Date(end); endFill.setDate(end.getDate() + (6 - end.getDay()));
    const cells: Date[] = []; const cur = new Date(start);
    while (cur <= endFill) { cells.push(new Date(cur)); cur.setDate(cur.getDate() + 1); }

    return (
      <div className="p-3 bg-gray-700 rounded-md shadow-lg border border-gray-600">
        <div className="flex items-center justify-between mb-2">
          <button type="button" onClick={() => handleMonth(-1)} className="text-gray-200 hover:text-white">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <span className="text-gray-100 text-sm">{displayDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          <button type="button" onClick={() => handleMonth(1)} className="text-gray-200 hover:text-white">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-300 mb-1">{daysOfWeek.map((d, index) => <div key={index}>{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            const inMonth = d.getMonth() === m;
            const sel = value && new Date(value + 'T00:00:00').toDateString() === d.toDateString();
            return (
              <button key={i} type="button" onClick={() => selectDay(d.getDate())}
                className={`h-8 rounded text-sm ${inMonth ? 'text-gray-100' : 'text-gray-500'} ${sel ? 'bg-primary-600 text-white' : 'hover:bg-gray-600'}`}>
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="relative" ref={ref}>
      <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      <button type="button" onClick={() => setIsOpen(!isOpen)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-left text-gray-100 focus:outline-none focus:ring-primary-500">
        {value || 'Select date'}
      </button>
      {isOpen && <div className="absolute mt-2 z-10">{render()}</div>}
    </div>
  );
};

export default DatePicker;

