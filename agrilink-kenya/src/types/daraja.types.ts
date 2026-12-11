export type DarajaEnvironment = "sandbox" | "production";

export type DarajaTokenResponse = {
  access_token: string;
  expires_in: string;
  token_type: string;
};

export type DarajaStkPushRequest = {
  BusinessShortCode: string;
  Password: string;
  Timestamp: string;
  TransactionType: "CustomerPayBillOnline";
  Amount: number;
  PartyA: string;
  PartyB: string;
  PhoneNumber: string;
  CallBackURL: string;
  AccountReference: string;
  TransactionDesc: string;
};

export type DarajaStkPushResponse = {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
};

export type DarajaStkPushError = {
  requestId: string;
  errorCode: string;
  errorMessage: string;
};

export type DarajaCallbackMetadataItem = {
  Name: string;
  Value: string | number;
};

export type DarajaCallbackBody = {
  stkCallback: {
    MerchantRequestID: string;
    CheckoutRequestID: string;
    ResultCode: number;
    ResultDesc: string;
    CallbackMetadata?: {
      Item: DarajaCallbackMetadataItem[];
    };
  };
};

export type DarajaQueryRequest = {
  BusinessShortCode: string;
  Password: string;
  Timestamp: string;
  CheckoutRequestID: string;
};

export type DarajaQueryResponse = {
  ResponseCode: string;
  ResponseDescription: string;
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: string;
  ResultDesc: string;
};

export type ParsedDarajaCallback = {
  checkoutRequestId: string;
  merchantRequestId: string;
  resultCode: number;
  resultDesc: string;
  amount: number | null;
  mpesaReceiptNumber: string | null;
  transactionDate: string | null;
  phoneNumber: string | null;
  isSuccess: boolean;
};