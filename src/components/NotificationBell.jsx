import { useEffect, useState } from 'react'
import { supabase, getOwnerKey } from '../lib/supabase'

export default function NotificationBell({ onNavigate }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])

  useEffect(() => {
    let channel
    async function load() {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)
      if (data) setItems(data)
    }
    load()
    channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => load()
      )
      .subscribe()
    const t = setInterval(load, 30000)
    return () => {
      if (channel) supabase.removeChannel(channel)
      clearInterval(t)
    }
  }, [])

  const unread = items.filter((n) => !n.is_read).length

  async function toggle() {
    setOpen(!open)
    if (!open && unread > 0) {
      const ids = items.filter((n) => !n.is_read).map((n) => n.id)
      await supabase.from('notifications').update({ is_read: true }).in('id', ids)
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    }
  }

  return (
    <div className="relative">
      <button
        onClick={toggle}
        className="relative p-2 rounded-full text-stone-600 hover:bg-stone-100 transition-colors"
        aria-label={unread > 0 ? `${unread} new notifications` : 'Notifications'}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 01-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full grid place-items-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[85vw] bg-white rounded-3xl border border-stone-200 shadow-2xl animate-scale-in overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-stone-100 font-bold text-sm">Notifications</div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-stone-400">No notifications yet. Activity on your listings and chats will appear here.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    setOpen(false)
                    if (onNavigate) onNavigate(n.link || '/rent')
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-stone-50 border-b border-stone-50 last:border-0 transition-colors"
                >
                  <p className="text-sm font-semibold">{n.title}</p>
                  {n.body && <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{n.body}</p>}
                  <p className="text-[10px] text-stone-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
