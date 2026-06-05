let listeners = []
let notificationId = 0

export function subscribe(listener) {
  listeners.push(listener)
  return () => {
    listeners = listeners.filter((l) => l !== listener)
  }
}

export function notify(message, type = 'success', duration = 3000) {
  const id = ++notificationId
  const notification = { id, message, type }

  listeners.forEach((listener) => listener(notification))

  if (duration > 0) {
    setTimeout(() => {
      listeners.forEach((listener) => listener({ id, removed: true }))
    }, duration)
  }

  return id
}

export function success(message, duration = 3000) {
  return notify(message, 'success', duration)
}

export function error(message, duration = 5000) {
  return notify(message, 'error', duration)
}
