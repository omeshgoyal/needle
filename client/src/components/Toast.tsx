import React from 'react';
import { useStore } from '../context/StoreContext';
import { CheckCircle2, Info, Sparkles } from 'lucide-react';

export const Toast: React.FC = () => {
  const { toast } = useStore();

  if (!toast) return null;

  return (
    <div className="fixed bottom-24 right-4 sm:right-6 z-50 max-w-sm bg-[#1A1A1A] border border-[#333333] text-[#F5F1EA] px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-slideUp">
      {toast.type === 'success' && (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      )}
      {toast.type === 'info' && (
        <Info className="w-4 h-4 text-[#A5A5A5] shrink-0" />
      )}
      {toast.type === 'accent' && (
        <Sparkles className="w-4 h-4 text-[#F28C45] shrink-0" />
      )}
      <p className="text-xs font-medium leading-relaxed">
        {toast.message}
      </p>
    </div>
  );
};
