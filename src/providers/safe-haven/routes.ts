export const safeHavenRoute = {
  vas: {
    // GET: Returns a list of all available services
    services: 'vas/services',

    // GET: Returns details of a specific service.
    singleService: (serviceId: string) => `vas/service/${serviceId}`,

    // GET: Returns a list of service categories for a specific service.
    serviceCategories: (serviceId: string) =>
      `vas/service/${serviceId}/service-categories`,

    // GET: Returns a list of products for a specific service category.
    categoryProducts: (serviceCategoryId: string) =>
      `vas/service-category/${serviceCategoryId}/products`,

    // GET: Returns details of a bill transaction by reference.
    billTransaction: (reference: string) => `vas/transaction/${reference}`,

    // POST: Verifies a customer for a specific product.
    verifyCustomer: 'vas/verify',

    // POST: Purchases airtime for a customer.
    purchaseAirtime: 'vas/pay/airtime',

    // POST: Purchases a data plan for a customer.
    purchaseData: 'vas/pay/data',

    // POST: Purchases an electricity token for a customer.
    purchaseElectricity: 'vas/pay/utility',

    // POST: Purchases a cable TV subscription for a customer.
    purchaseCableTv: 'vas/pay/cable-tv',
  },
  accounts: {
    // GET: Returns the details and balance of a specific account.
    single: (accountNumber: string) => `accounts/${accountNumber}`,
  },
} as const;
