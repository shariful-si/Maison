export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phone?: string;
  address?: string;
  zone?: string;
  provider?: string;
  wishlist?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserOrderRecord {
  id?: string;
  ref: string;
  userId: string;
  items: string;
  total: number;
  status: 'pending' | 'confirmed' | 'delivered';
  zone?: string;
  address?: string;
  phone?: string;
  createdAt: string;
  lineItems?: Array<{
    name: string;
    brand: string;
    spec: string;
    qty: number;
    price: number;
  }>;
}
