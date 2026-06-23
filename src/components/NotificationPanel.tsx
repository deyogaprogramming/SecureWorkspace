import React from 'react';
import { 
  Bell, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  X, 
  Trash2, 
  BellOff 
} from 'lucide-react';
import { InstantNotification } from '../types';

interface NotificationPanelProps {
  notifications: InstantNotification[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationPanel({
  notifications,
  onMarkAsRead,
  onClearAll,
  isOpen,
  onClose
}: NotificationPanelProps) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="absolute right-0 top-14 w-80 md:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-40 overflow-hidden animate-fade-in text-slate-250">
      {/* Header */}
      <div className="p-4 bg-slate-950/80 border-b border-slate-800/80 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-indigo-400" />
          <h4 className="font-bold text-sm text-white">Notifikasi Real-Time</h4>
          {unreadCount > 0 && (
            <span className="bg-rose-600 text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full font-bold">
              {unreadCount} Baru
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {notifications.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-slate-500 hover:text-rose-400 p-1 rounded-md transition-colors"
              title="Hapus Semua"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 p-1 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* List */}
      <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/60 font-sans">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-500 space-y-2">
            <BellOff className="w-8 h-8 mx-auto text-slate-600" />
            <p className="text-xs font-mono">Kotak masuk notifikasi kosong.</p>
          </div>
        ) : (
          notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => onMarkAsRead(notif.id)}
              className={`p-3.5 flex items-start gap-3 hover:bg-slate-950/30 transition-colors cursor-pointer relative ${
                !notif.read ? 'bg-indigo-950/5' : ''
              }`}
            >
              {/* Unread dot */}
              {!notif.read && (
                <div className="absolute left-1.5 top-1/2 -mt-1 w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></div>
              )}

              {/* Dynamic Icons */}
              <div className="mt-0.5">
                {notif.type === 'success' && (
                  <CheckCircle className="w-4.5 h-4.5 text-emerald-400" />
                )}
                {notif.type === 'warning' && (
                  <AlertCircle className="w-4.5 h-4.5 text-amber-400" />
                )}
                {notif.type === 'error' && (
                  <AlertCircle className="w-4.5 h-4.5 text-rose-400" />
                )}
                {notif.type === 'info' && (
                  <Info className="w-4.5 h-4.5 text-indigo-400" />
                )}
              </div>

              {/* Content */}
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex justify-between items-start gap-2">
                  <p className={`text-xs font-bold truncate ${!notif.read ? 'text-white' : 'text-slate-300'}`}>
                    {notif.title}
                  </p>
                  <span className="text-[9px] font-mono text-slate-500 whitespace-nowrap self-start">
                    {notif.timestamp.slice(11, 19)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal break-words">
                  {notif.message}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
