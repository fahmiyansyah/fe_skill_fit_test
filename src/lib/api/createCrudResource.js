function nextId(collection) {
  return collection.reduce((highest, item) => Math.max(highest, Number(item.id) || 0), 0) + 1
}

export function createCrudResource({ hooks, resourceName, setData }) {
  return {
    create(payload) {
      setData((currentData) => {
        const resourceItems = currentData[resourceName] ?? []
        const enrichedPayload = { ...payload, id: nextId(resourceItems) }
        const preparedData = hooks.run(resourceName, 'beforeCreate', currentData, enrichedPayload)
        const nextData = {
          ...preparedData,
          [resourceName]: [...(preparedData[resourceName] ?? []), enrichedPayload],
        }

        return hooks.run(resourceName, 'afterCreate', nextData, enrichedPayload)
      })
    },
    update(id, payload) {
      setData((currentData) => {
        const preparedData = hooks.run(resourceName, 'beforeUpdate', currentData, payload)
        const nextData = {
          ...preparedData,
          [resourceName]: (preparedData[resourceName] ?? []).map((item) =>
            item.id === id ? { ...item, ...payload } : item,
          ),
        }

        return hooks.run(resourceName, 'afterUpdate', nextData, { ...payload, id })
      })
    },
    remove(id) {
      setData((currentData) => {
        const preparedData = hooks.run(resourceName, 'beforeDelete', currentData, { id })
        const nextData = {
          ...preparedData,
          [resourceName]: (preparedData[resourceName] ?? []).filter((item) => item.id !== id),
        }

        return hooks.run(resourceName, 'afterDelete', nextData, { id })
      })
    },
  }
}
