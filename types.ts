
export enum MarketType {
  Plaza = 'Plaza (Frescos)',
  Grano = 'Grano (Empacados)'
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  marketType: MarketType;
  completed: boolean;
  createdAt: number;
}

export interface ShoppingList {
  id: string;
  name: string;
  items: ShoppingItem[];
}

export enum Category {
  Produce = 'Frutas y Verduras',
  Dairy = 'Lácteos',
  Meat = 'Carnes y Pescados',
  Bakery = 'Panadería',
  Pantry = 'Despensa',
  Frozen = 'Congelados',
  Household = 'Hogar y Limpieza',
  Beverages = 'Bebidas',
  Other = 'Otros'
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  items?: Array<{
    name: string;
    quantity: string;
    category: Category;
  }>;
  listName?: string;
}

export interface AIResponse {
  listName?: string;
  explanation: string;
  items: Array<{
    name: string;
    quantity: string;
    category: Category;
    marketType?: MarketType;
  }>;
}
