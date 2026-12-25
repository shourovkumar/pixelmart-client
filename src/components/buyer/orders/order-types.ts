export type OrderStatus = 'pending_payment' | 'completed' | 'cancelled' | 'expired' | 'refunded';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'review_required'
  | 'refunded';

export interface BuyerOrderItem {
  productId: string;
  productName: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string;
  fileType: string;

  seller: {
    name: string;
  };

  quantity: number;
  regularUnitPrice: number;
  discountUnitPrice: number | null;
  unitPrice: number;
  lineTotal: number;
}

export interface BuyerOrder {
  id: string;
  orderNumber: string;
  items: BuyerOrderItem[];
  itemCount: number;
  currency: string;
  subtotal: number;
  total: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export interface OrderPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface BuyerOrdersResponse {
  success?: boolean;
  message?: string;

  data?: {
    orders?: BuyerOrder[];
    pagination?: OrderPagination;
  };
}
