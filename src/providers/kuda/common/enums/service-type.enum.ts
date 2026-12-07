export enum KUDA_SERVICE_TYPE {
  ADMIN_CREATE_VIRTUAL_ACCOUNT = 'ADMIN_CREATE_VIRTUAL_ACCOUNT', // Create a virtual account under your main account
  ADMIN_VIRTUAL_ACCOUNTS = 'ADMIN_VIRTUAL_ACCOUNTS', // Get all Virtual account
  ADMIN_UPDATE_VIRTUAL_ACCOUNT = 'ADMIN_UPDATE_VIRTUAL_ACCOUNT', // Update virtual account details
  ADMIN_DISABLE_VIRTUAL_ACCOUNT = 'ADMIN_DISABLE_VIRTUAL_ACCOUNT', // Deactivate a virtual account
  ADMIN_ENABLE_VIRTUAL_ACCOUNT = 'ADMIN_ENABLE_VIRTUAL_ACCOUNT', // Reactivate a virtual account
  RETRIEVE_SINGLE_VIRTUAL_ACCOUNT = 'RETRIEVE_SINGLE_VIRTUAL_ACCOUNT', // Retrieve the details on a created virtual account
  BANK_LIST = 'BANK_LIST', // Get a list of all banks
  NAME_ENQUIRY = 'NAME_ENQUIRY', // Retrieve the name linked to a bank account
  SINGLE_FUND_TRANSFER = 'SINGLE_FUND_TRANSFER', // Transfer money from your main account
  VIRTUAL_ACCOUNT_FUND_TRANSFER = 'VIRTUAL_ACCOUNT_FUND_TRANSFER', // Transfer money from a virtual account
  TRANSACTION_STATUS_QUERY = 'TRANSACTION_STATUS_QUERY', // Get the status of a bank transfer
  RETRIEVE_VIRTUAL_ACCOUNT_BALANCE = 'RETRIEVE_VIRTUAL_ACCOUNT_BALANCE', // Retrieve the account balance on a virtual account
  ADMIN_MAIN_ACCOUNT_TRANSACTIONS = 'ADMIN_MAIN_ACCOUNT_TRANSACTIONS', // Get all the transactions on your  account
  ADMIN_MAIN_ACCOUNT_FILTERED_TRANSACTIONS = 'ADMIN_MAIN_ACCOUNT_FILTERED_TRANSACTIONS', // Get a date filtered range of transactions on your account
  ADMIN_VIRTUAL_ACCOUNT_TRANSACTIONS = 'ADMIN_VIRTUAL_ACCOUNT_TRANSACTIONS', // Get all the transactions on a virtual account
  ADMIN_VIRTUAL_ACCOUNT_FILTERED_TRANSACTIONS = 'ADMIN_VIRTUAL_ACCOUNT_FILTERED_TRANSACTIONS', // Get a date filtered range of transactions on a virtual account
  FUND_VIRTUAL_ACCOUNT = 'FUND_VIRTUAL_ACCOUNT', // Transfer money from your main account to a virtual account
  WITHDRAW_VIRTUAL_ACCOUNT = 'WITHDRAW_VIRTUAL_ACCOUNT', // Transfer money from a virtual account to your main account
  UPDATE_VIRTUAL_ACCOUNT_LIMIT = 'UPDATE_VIRTUAL_ACCOUNT_LIMIT', // ​Update transfer limits up to N5,000,000 daily on your most critical virtual accounts.
  GET_BILLERS = 'GET_BILLERS', // Get a list of available billers
  GET_BILLERS_BY_TYPE = 'GET_BILLERS_BY_TYPE', // Get a list of billers by type
  GET_GIFT_CARD = 'GET_GIFT_CARD', // Get a list of all available gift cards
  ADMIN_PURCHASE_BILL = 'ADMIN_PURCHASE_BILL', // Purchase a bill using your main account
  BILL_TSQ = 'BILL_TSQ', // Get the status of a bill purchase
  VERIFY_BILL_CUSTOMER = 'VERIFY_BILL_CUSTOMER', // Verify the customer information
}
