"use client";

import { useState, useEffect, useRef } from "react";
import type { UserInfo } from "@/app/page";

interface Notification {
  id: number;
  letterId: number | null;
  proformaId: number | null;
  toDepartment: string | null;
  action: string;
  comment: string | null;
  isRead: boolean;
  createdAt: string;
  letterNumber: string | null;
  proformaNumber: string | null;
}

interface Props {
  user: UserInfo;
  onViewLetter: (id: number) => void;
  onViewProforma: (id: number) => void;
}

const actionLabels: Record<string, string> = {
  refer: "ارجاع جدید",
  submit: "ارسال برای تایید",
  approved: "تایید شد",
  rejected: "رد شد",
  revised: "نیاز به اصلاح",
};

const actionIcons: Record<string, string> = {
  refer: "📨",
  submit: "📤",
  approved: "✅",
  rejected: "❌",
  revised: "🔄",
};

export default function NotificationBell({ user, onViewLetter, onViewProforma }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  const fetchNotifications = async () => {
    try {
      const params = new URLSearchParams();
      if (user.departmentName) params.set("department", user.departmentName);
      params.set("userId", user.id.toString());
      
      const res = await fetch(`/api/notifications?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const items = data.items || [];
        setNotifications(items);
        setUnreadCount(data.unreadCount || 0);
        
        // Check for new notifications
        if (prevCountRef.current > 0 && items.length > prevCountRef.current) {
          setHasNew(true);
          setTimeout(() => setHasNew(false), 3000);
          // Play notification sound or show toast
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("اعلان جدید", {
              body: `${items.length - prevCountRef.current} مورد جدید در کارتابل شما`,
            });
          }
        }
        prevCountRef.current = items.length;
      }
    } catch {}
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // Poll every 15s

    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [user]);

  const markAsRead = async (id: number) => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch {}
  };

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true, department: user.departmentName }),
      });
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleClick = (notif: Notification) => {
    markAsRead(notif.id);
    setIsOpen(false);
    if (notif.letterId) onViewLetter(notif.letterId);
    else if (notif.proformaId) onViewProforma(notif.proformaId);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2.5 rounded-xl transition-all duration-200 ${
          hasNew ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white animate-pulse" : "bg-white hover:bg-gray-50 text-gray-700 shadow-sm border border-gray-200"
        }`}
      >
        <span className="text-lg">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1.5 shadow-lg animate-bounce">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
        {hasNew && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full animate-ping opacity-75"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-3 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden slide-in max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold">اعلانات</h3>
                <p className="text-xs text-white/80 mt-1">
                  {unreadCount > 0 ? `${unreadCount} اعلان خوانده نشده` : "همه اعلانات خوانده شده"}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition"
                >
                  خواندن همه
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div className="overflow-auto flex-1 max-h-[400px] scrollbar-thin">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">📭</span>
                </div>
                <p className="text-gray-500 text-sm">اعلانی وجود ندارد</p>
                <p className="text-xs text-gray-400 mt-1">ارجاعات جدید اینجا نمایش داده می‌شوند</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleClick(notif)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition flex gap-3 ${!notif.isRead ? "bg-blue-50/50 border-r-4 border-blue-500" : ""}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      notif.action === "approved" ? "bg-green-100" :
                      notif.action === "rejected" ? "bg-red-100" :
                      notif.action === "revised" ? "bg-orange-100" :
                      notif.action === "submit" ? "bg-purple-100" : "bg-blue-100"
                    }`}>
                      <span>{actionIcons[notif.action] || "📄"}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm truncate">
                          {actionLabels[notif.action] || notif.action}
                        </span>
                        {!notif.isRead && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0"></span>
                        )}
                        <span className="text-xs text-gray-400 mr-auto whitespace-nowrap">
                          {new Date(notif.createdAt).toLocaleDateString("fa-IR")} {new Date(notif.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 truncate">
                        {notif.letterNumber || notif.proformaNumber || `#${notif.letterId || notif.proformaId}`}
                      </p>
                      {notif.comment && (
                        <p className="text-xs text-gray-500 mt-1 truncate">{notif.comment}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t bg-gray-50 text-center">
            <p className="text-xs text-gray-400">به‌روزرسانی خودکار هر ۱۵ ثانیه</p>
          </div>
        </div>
      )}
    </div>
  );
}
