'use client';

import React, { useState } from 'react';
import { sendBroadcast } from '@/app/actions/incident';

export default function BroadcastForm() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) return;
    
    setLoading(true);
    setSuccess(false);
    
    const result = await sendBroadcast(message);
    
    setLoading(false);
    if (result.success) {
      setSuccess(true);
      setMessage('');
      setTimeout(() => setSuccess(false), 3000);
    }
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">broadcast_on_home</span>
        <h3 className="font-label-md text-label-md font-bold uppercase">Broadcast Message</h3>
      </div>
      
      {success && (
        <div className="bg-[#D4EDDA] text-[#155724] p-3 rounded-lg text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          Pesan berhasil dikirim!
        </div>
      )}

      <div className="relative">
        <textarea 
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-body-sm text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent min-h-[100px] resize-none" 
          placeholder="Tulis pesan untuk semua jamaah atau kelompok tertentu..."
        />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-primary-fixed text-on-primary-fixed-variant text-[10px] rounded font-bold">Semua Kloter</span>
          <span className="px-2 py-1 bg-surface-container-highest text-on-surface-variant text-[10px] rounded font-bold cursor-pointer hover:bg-outline-variant/30">+ Pilih</span>
        </div>
        <button 
          onClick={handleSend}
          disabled={loading || !message.trim()}
          className="px-6 py-2 bg-primary text-white font-label-md text-label-md rounded-lg shadow-sm hover:bg-primary-container transition-all flex items-center gap-2 disabled:opacity-70"
        >
          <span className="material-symbols-outlined text-[18px]">send</span> 
          {loading ? 'Mengirim...' : 'Kirim Pesan'}
        </button>
      </div>
    </div>
  );
}
