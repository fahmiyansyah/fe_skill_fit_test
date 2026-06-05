import { useEffect, useState } from 'react'
import { subscribe } from '../../lib/notifications'

export function NotificationCenter() {
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    return subscribe((notification) => {
      if (notification.removed) {
        setNotifications((current) => current.filter((n) => n.id !== notification.id))
      } else {
        setNotifications((current) => [...current, notification])
      }
    })
  }, [])

  return (
    <div className="notification-center">
      {notifications.map((notif) => (
        <div key={notif.id} className={`notification notification--${notif.type}`}>
          {notif.message}
        </div>
      ))}
    </div>
  )
}
