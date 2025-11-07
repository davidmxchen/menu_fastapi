// Mock data for development
const MOCK_AVAILABLE_ORDERS = [
  {
    id: 1,
    restaurant: {
      id: 101,
      name: 'Burger King',
      address: '123 Main St'
    },
    customer: {
      id: 201,
      name: 'John Doe',
      address: '456 Oak Ave'
    },
    items: [
      { id: 301, name: 'Whopper', quantity: 2 },
      { id: 302, name: 'French Fries', quantity: 1 }
    ],
    distance: 3.2,
    pay: 8.50,
    status: 'pending',
    date: new Date().toISOString()
  },
  {
    id: 2,
    restaurant: {
      id: 102,
      name: 'Pizza Hut',
      address: '789 Pine St'
    },
    customer: {
      id: 202,
      name: 'Jane Smith',
      address: '321 Elm St'
    },
    items: [
      { id: 303, name: 'Pepperoni Pizza', quantity: 1 },
      { id: 304, name: 'Garlic Bread', quantity: 1 }
    ],
    distance: 2.5,
    pay: 7.25,
    status: 'pending',
    date: new Date().toISOString()
  }
];

const MOCK_DRIVER_ORDERS = [
  {
    id: 3,
    restaurant: {
      id: 103,
      name: 'Taco Bell',
      address: '567 Maple St'
    },
    customer: {
      id: 203,
      name: 'Bob Johnson',
      address: '890 Cedar Ave'
    },
    items: [
      { id: 305, name: 'Crunchy Taco', quantity: 3 },
      { id: 306, name: 'Nachos', quantity: 1 }
    ],
    distance: 1.8,
    pay: 6.75,
    status: 'completed',
    date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // yesterday
  },
  {
    id: 4,
    restaurant: {
      id: 104,
      name: 'Subway',
      address: '432 Birch St'
    },
    customer: {
      id: 204,
      name: 'Sarah Williams',
      address: '765 Pine Ave'
    },
    items: [
      { id: 307, name: 'Turkey Sub', quantity: 1 },
      { id: 308, name: 'Chips', quantity: 1 },
      { id: 309, name: 'Soda', quantity: 1 }
    ],
    distance: 2.1,
    pay: 7.00,
    status: 'active',
    date: new Date().toISOString()
  }
];

/**
 * Get available orders for the driver
 */
export const getAvailableOrders = async () => {
  // In a real app, this would be an API call
  return new Promise(resolve => {
    // Simulate network delay
    setTimeout(() => {
      resolve(MOCK_AVAILABLE_ORDERS);
    }, 1000);
  });
};

/**
 * Get orders for the current driver
 */
export const getDriverOrders = async () => {
  // In a real app, this would be an API call
  return new Promise(resolve => {
    // Simulate network delay
    setTimeout(() => {
      resolve(MOCK_DRIVER_ORDERS);
    }, 1000);
  });
};

/**
 * Get details for a specific order
 */
export const getOrderDetails = async (orderId) => {
  // In a real app, this would be an API call
  return new Promise((resolve, reject) => {
    // Simulate network delay
    setTimeout(() => {
      // Combine both arrays to search for the order
      const allOrders = [...MOCK_AVAILABLE_ORDERS, ...MOCK_DRIVER_ORDERS];
      const order = allOrders.find(o => o.id === orderId);
      
      if (order) {
        resolve(order);
      } else {
        reject(new Error('Order not found'));
      }
    }, 800);
  });
};

/**
 * Update the status of an order
 */
export const updateOrderStatus = async (orderId, status) => {
  // In a real app, this would be an API call
  return new Promise((resolve, reject) => {
    // Simulate network delay
    setTimeout(() => {
      // Combine both arrays to search for the order
      const allOrders = [...MOCK_AVAILABLE_ORDERS, ...MOCK_DRIVER_ORDERS];
      const orderIndex = allOrders.findIndex(o => o.id === orderId);
      
      if (orderIndex !== -1) {
        allOrders[orderIndex].status = status;
        resolve(allOrders[orderIndex]);
      } else {
        reject(new Error('Order not found'));
      }
    }, 800);
  });
};
