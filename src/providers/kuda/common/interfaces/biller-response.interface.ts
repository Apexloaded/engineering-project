interface IKudaBaseResponse {
  message: string;
  status: boolean;
  configId: string;
  statusCode: string;
}

interface IKudaBaseEntity {
  id: string;
  name: string;
  description: string;
}

export interface IKudaBillerItems extends IKudaBaseEntity {
  kudaIdentifier: string;
  amount: number;
  isFixedPrice: boolean;
  billerId: string;
  isActive: boolean;
  vendingAggregator: any;
}

export interface IKudaBiller extends IKudaBaseEntity {
  billerIconUrl: string;
  billTypeId: string;
  billItems: IKudaBillerItems[];
}

export interface IGetKudaBillerResponse extends IKudaBaseResponse {
  data: {
    billers: IKudaBiller[];
  };
}

export interface IKudaGiftCardItems {
  local_Product_Value_Min: number;
  local_Product_Value_Max: number;
  kuda_Identifier: string;
  amount_In_Naira: number;
  rate: number;
}

export interface IKudaGiftCardCountry {
  name: string;
  image: string;
  packageName: string;
  currency: string;
  items: IKudaGiftCardItems[];
}

export interface IKudaGiftCard {
  package: string;
  image: string;
  category: string;
  countries: IKudaGiftCardCountry[];
}

export interface IGetKudaGiftCardResponse extends IKudaBaseResponse {
  data: {
    giftCardData: {
      categories: string[];
      giftItems: IKudaGiftCard[];
    };
  };
}

export interface IKudaBillPurchaseResponse extends IKudaBaseResponse {
  data: {
    reference: string;
    pin: string | null;
  };
}

export interface IKudaBillValidationResponse extends IKudaBaseResponse {
  data: {
    customerName: string;
  };
}

export interface IKudaBillStatusResponse extends IKudaBaseResponse {
  data: {
    finalStatus: 'Successful' | 'Failed' | 'Pending';
    transactionStatus: number;
    postingStatus: number;
    billerAggregatorStatus: string;
    pin: {
      number: string;
      serial: string | null;
      instructions: string | null;
    } | null;
    hasBeenReversed: boolean | null;
  };
}
