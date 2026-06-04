export function createLifecycleManager() {
  const registry = new Map()

  function getKey(resourceName, hookName) {
    return `${resourceName}:${hookName}`
  }

  return {
    register(resourceName, hookName, handler) {
      const key = getKey(resourceName, hookName)
      const currentHandlers = registry.get(key) ?? []
      registry.set(key, [...currentHandlers, handler])
    },
    run(resourceName, hookName, currentData, payload) {
      const handlers = registry.get(getKey(resourceName, hookName)) ?? []
      return handlers.reduce(
        (nextData, handler) => handler({ currentData, nextData, payload }) ?? nextData,
        currentData,
      )
    },
  }
}
