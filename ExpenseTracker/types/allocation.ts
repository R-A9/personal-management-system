export interface Allocation {
    id: string;
    name: string;
    description?: string;
    source_type: 'income' | 'payment_method' | 'balance';
    source_value: string;
    target_name: string;
    target_description?: string;
    percentage: number;
    currency: string;
    is_active?: boolean;
    auto_allocate?: boolean;
    priority?: number;
}
