export const resourceRegistry = {
  residents: {
    endpoint: '/api/residents',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete'],
  },
  houses: {
    endpoint: '/api/houses',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete'],
  },
  houseResidents: {
    endpoint: '/api/house-residents',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate'],
  },
  payments: {
    endpoint: '/api/payments',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate'],
  },
  expenses: {
    endpoint: '/api/expenses',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate'],
  },
  expenseCategories: {
    endpoint: '/api/expense-categories',
    primaryKey: 'id',
    hooks: ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate'],
  },
}
