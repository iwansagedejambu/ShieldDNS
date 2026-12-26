import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

export const DynamicToast: React.FC<{ toast: ToastMessage | null }> = ({ toast }) => {
  if (!toast) return null;
  const tone = toast.tone || 'success';

  return (
    <div
      key={toast.id}
      className="animate-apple-toast fixed left-1/2 top-4 z-[60] flex items-center gap-2 rounded-lg border border-[#30363d] bg-[#161b22] px-3.5 py-2 text-[13px] font-medium text-[#f0f6fc] shadow-lg"
    >
      {tone === 'success' && <CheckCircle2 className="h-4 w-4 text-[#3fb950]" />}
      {tone === 'error' && <AlertCircle className="h-4 w-4 text-[#f85149]" />}
      {tone === 'info' && <Info className="h-4 w-4 text-[#58a6ff]" />}
      <span>{toast.text}</span>
    </div>
  );
};
