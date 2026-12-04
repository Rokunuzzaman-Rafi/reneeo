import {
  Product,
  Order,
  ServicingTicket,
  ServicingSummary,
  SparePartItem,
  ExchangeTicket,
  Article,
} from './data';

const API_BASE =
  (import.meta as any).env?.VITE_API_URL ||
  (typeof window !== 'undefined' ? '/api' : 'http://localhost:4000/api');

export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

const ADMIN_ALLOWED_ROLES = new Set(['admin', 'super_admin', 'lab_tech', 'manager', 'operations']);

export class AdminApi {
  private static token: string | null = null;

  static setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('reneoo_admin_jwt', token);
    }
  }

  static getToken(): string | null {
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('reneoo_admin_jwt');
    }
    return this.token;
  }

  static getStoredUser(): AdminSessionUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('reneoo_admin_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  static isAuthenticated(): boolean {
    return !!this.getToken();
  }

  static logout() {
    this.clearToken();
  }

  static async ensureAuthenticated(): Promise<string | null> {
    const existing = this.getToken();
    if (!existing && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('reneoo:auth-required'));
    }
    return existing;
  }

  static async checkBackendHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/health`, { method: 'GET', signal: AbortSignal.timeout(2500) });
      return res.ok;
    } catch {
      return false;
    }
  }

  private static headers() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  static clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('reneoo_admin_jwt');
      localStorage.removeItem('reneoo_admin_user');
    }
  }

  private static async fetchWithAuth(url: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.ensureAuthenticated();
    if (!token) {
      throw new Error('Authentication required');
    }
    const res = await fetch(url, {
      ...init,
      headers: {
        ...this.headers(),
        ...(init.headers || {}),
      },
    });
    if (res.status === 401) {
      this.clearToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('reneoo:auth-required'));
      }
      throw new Error('Session expired. Please sign in again.');
    }
    return res;
  }

  private static unwrap(json: any) {
    return json?.data !== undefined ? json.data : json;
  }

  // Auth
  static async login(email: string, password: string) {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error('Cannot reach backend API server');
    }
    if (!res.ok) {
      if (res.status === 404 || res.status >= 500) {
        throw new Error(`Backend API unreachable (HTTP ${res.status}). Ensure backend is running and VITE_API_URL is configured.`);
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Invalid email or password');
    }
    const json = await res.json();
    const data = this.unwrap(json);
    const user = data?.user;
    if (!user || !ADMIN_ALLOWED_ROLES.has(String(user.role || '').toLowerCase())) {
      throw new Error('Access denied: Admin or Staff role required');
    }
    const token = data?.accessToken || json.accessToken;
    if (token) {
      this.setToken(token);
      if (typeof window !== 'undefined') {
        localStorage.setItem('reneoo_admin_user', JSON.stringify(user));
      }
    }
    return data;
  }

  // Products
  static async getProducts(): Promise<Product[]> {
    const res = await fetch(`${API_BASE}/products`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch products');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateProductStock(id: string, delta: number) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/products/${id}/stock`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ delta }),
    });
    if (!res.ok) throw new Error('Failed to update stock');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateProduct(id: string, patch: Partial<Product>) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error('Failed to update product');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async createProduct(product: Partial<Product>) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(product),
    });
    if (!res.ok) throw new Error('Failed to create product');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async deleteProduct(id: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to delete product');
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getOrders(): Promise<Order[]> {
    const res = await fetch(`${API_BASE}/orders`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch orders');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateOrderStatus(id: string, status: string, note?: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/orders/${id}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, note }),
    });
    if (!res.ok) throw new Error('Failed to update order');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async dispatchOrderCourier(id: string, payload: {
    courierName: string;
    trackingNumber?: string;
    codAmount?: number;
    pickupHub?: string;
    barcodeOrSerial?: string;
    courierNotes?: string;
    deliveryType?: string;
    parcelWeight?: number;
    assignedRider?: string;
    deliveryOtp?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(id)}/dispatch`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to dispatch order with courier');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async getCourierSettings() {
    const res = await fetch(`${API_BASE}/orders/logistics/courier-settings`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch courier settings');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async getCourierReport(params?: {
    period?: 'daily' | 'monthly' | 'custom' | 'all';
    date?: string;
    month?: string;
    startDate?: string;
    endDate?: string;
    courier?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.period) query.set('period', params.period);
    if (params?.date) query.set('date', params.date);
    if (params?.month) query.set('month', params.month);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.courier && params.courier !== 'all') query.set('courier', params.courier);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`${API_BASE}/orders/logistics/courier-report${qs}`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to fetch courier report');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async updateCourierSettings(settings: any) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/orders/logistics/courier-settings`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error('Failed to update courier settings');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async testCourierConnection(provider: string, credentials?: any) {
    const res = await fetch(`${API_BASE}/orders/logistics/test-connection`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ provider, credentials }),
    });
    if (!res.ok) throw new Error('Failed to test courier connection');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async getOrderWaybill(id: string) {
    const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(id)}/waybill`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to get waybill');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async trackOrderCourier(id: string) {
    const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(id)}/courier-track`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to track courier consignment');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async settleOrderCod(id: string, payload: { collectedAmountBDT: number; courierFeeBDT?: number; bankAccountId?: string }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(id)}/cod-settlement`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to settle courier COD');
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getServicing(status?: string): Promise<ServicingTicket[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`${API_BASE}/servicing${query}`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch servicing tickets');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async getServicingSummary(): Promise<ServicingSummary> {
    const res = await fetch(`${API_BASE}/servicing/summary`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch servicing summary');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async getServicingTicket(id: string): Promise<ServicingTicket> {
    const res = await fetch(`${API_BASE}/servicing/${encodeURIComponent(id)}`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch servicing ticket details');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async createServicingTicket(payload: {
    deviceType?: string;
    modelName: string;
    serialNumber?: string;
    imei?: string;
    issues: string[];
    issueDescription?: string;
    serviceMode?: string;
    preferredSlot?: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    customerAddress?: string;
    estimatedCost?: number;
  }): Promise<ServicingTicket> {
    const res = await fetch(`${API_BASE}/servicing`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create repair ticket');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateServicingStatus(
    id: string,
    status: string,
    technician?: string,
    extras?: {
      benchNumber?: string;
      technicianNotes?: string;
      customerAddress?: string;
      laborChargeBDT?: number;
      isPaid?: boolean;
    },
  ): Promise<ServicingTicket> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({
        status,
        assignedTechnician: technician,
        ...extras,
      }),
    });
    if (!res.ok) throw new Error('Failed to update servicing ticket');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async getSpareParts(): Promise<SparePartItem[]> {
    const res = await fetch(`${API_BASE}/servicing/spare-parts`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch spare parts catalog');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async createSparePart(dto: {
    partNumber: string;
    name: string;
    category: string;
    compatibleModels: string[];
    costPriceBDT: number;
    sellingPriceBDT: number;
    stockQuantity?: number;
    minStockAlert?: number;
  }): Promise<SparePartItem> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/spare-parts`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create spare part');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateSparePart(
    id: string,
    dto: Partial<{
      partNumber: string;
      name: string;
      category: string;
      compatibleModels: string[];
      costPriceBDT: number;
      sellingPriceBDT: number;
      stockQuantity: number;
      minStockAlert: number;
    }>,
  ): Promise<SparePartItem> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/spare-parts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update spare part');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async deleteSparePart(id: string): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/spare-parts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete spare part');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async addPartToTicket(
    ticketId: string,
    payload: { sparePartId: string; quantity?: number; installedByTechnician?: string },
  ): Promise<ServicingTicket> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/tickets/${encodeURIComponent(ticketId)}/parts`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to allocate spare part');
    }
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getExchange(): Promise<ExchangeTicket[]> {
    const res = await this.fetchWithAuth(`${API_BASE}/exchange`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to fetch exchange tickets');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateExchange(
    id: string,
    status?: string,
    finalPayoutAmount?: number,
    payoutAccount?: string,
  ) {
    const res = await this.fetchWithAuth(`${API_BASE}/exchange/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...(status !== undefined ? { status } : {}),
        ...(finalPayoutAmount !== undefined ? { finalPayoutAmount } : {}),
        ...(payoutAccount !== undefined ? { payoutAccount } : {}),
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update exchange request');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async deleteExchange(id: string) {
    const res = await this.fetchWithAuth(`${API_BASE}/exchange/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete exchange request');
    }
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getArticles(): Promise<Article[]> {
    const res = await fetch(`${API_BASE}/blog`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch articles');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async createArticle(article: Partial<Article>): Promise<Article> {
    const res = await this.fetchWithAuth(`${API_BASE}/blog`, {
      method: 'POST',
      body: JSON.stringify(article),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create article');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async updateArticle(slug: string, article: Partial<Article>): Promise<Article> {
    const res = await this.fetchWithAuth(`${API_BASE}/blog/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(article),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update article');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async deleteArticle(slug: string): Promise<{ success: boolean; message: string }> {
    const res = await this.fetchWithAuth(`${API_BASE}/blog/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete article');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async uploadArticleImage(dataUri: string, filename?: string): Promise<{ url: string; filename: string }> {
    const res = await this.fetchWithAuth(`${API_BASE}/blog/upload-image`, {
      method: 'POST',
      body: JSON.stringify({ dataUri, filename }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to upload article image');
    }
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getSettings(): Promise<Record<string, any>> {
    const res = await fetch(`${API_BASE}/settings`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch settings');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateSetting(key: string, value: Record<string, any>) {
    const res = await this.fetchWithAuth(`${API_BASE}/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify(value),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update setting');
    }
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getTradeInModels(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/settings/trade-in/models`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch trade-in models');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async upsertTradeInModel(model: any) {
    const res = await this.fetchWithAuth(`${API_BASE}/settings/trade-in/models`, {
      method: 'POST',
      body: JSON.stringify(model),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to save trade-in model');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async deleteTradeInModel(id: string) {
    const res = await this.fetchWithAuth(`${API_BASE}/settings/trade-in/models/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete trade-in model');
    }
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getTradeInAppraisals(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/retail/trade-in/appraisals`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch trade-in appraisals');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async appraiseTradeIn(payload: {
    customerName: string;
    customerPhone: string;
    deviceCategory: string;
    modelName: string;
    serialNumberOrImei?: string;
    storage: string;
    screenCondition: 'mint' | 'minor_scratches' | 'deep_scratches' | 'cracked';
    batteryHealthPercent: number;
    bodyCondition: 'mint' | 'light_wear' | 'dents_scuffs' | 'bent';
    icloudUnlocked: boolean;
    genuinePartsStatus: 'all_original' | 'battery_replaced' | 'screen_replaced' | 'unknown';
    boxAndAccessories: 'full_box_and_cable' | 'cable_only' | 'device_only';
    staffAdjustedValueBDT?: number;
    payoutMode?: 'store_credit_voucher' | 'bkash' | 'cash';
    inspectedBy: string;
  }) {
    const res = await fetch(`${API_BASE}/retail/trade-in/appraise`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to submit trade-in appraisal');
    }
    const json = await res.json();
    return this.unwrap(json);
  }





  static async updateTradeInAppraisal(
    id: string,
    payload: { status?: string; staffAdjustedValueBDT?: number; payoutMode?: string },
  ) {
    const res = await fetch(`${API_BASE}/retail/trade-in/appraisals/${id}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update trade-in appraisal');
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getServicingCatalog(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/settings/servicing/catalog`, { headers: this.headers() });
    if (!res.ok) throw new Error('Failed to fetch servicing catalog');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async upsertServicingItem(item: any) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/settings/servicing/catalog`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(item),
    });
    if (!res.ok) throw new Error('Failed to save servicing item');
    const json = await res.json();
    return this.unwrap(json);
  }





  static async deleteServicingItem(id: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/settings/servicing/catalog/${id}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to delete servicing item');
    const json = await res.json();
    return this.unwrap(json);
  }




  static async getProcurementSummary() {
    try {
      const res = await fetch(`${API_BASE}/procurement/summary`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getProcurementSuppliers() {
    try {
      const res = await fetch(`${API_BASE}/procurement/suppliers`, { headers: this.headers() });
      if (res.ok) {
        const raw = this.unwrap(await res.json());
        if (Array.isArray(raw)) {
          return raw.map((s: any) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            country: s.country,
            city: s.city,
            currency: (s.currency || 'USD') as any,
            contactPerson: s.contactPerson || 'Export Director',
            phone: s.phone,
            email: s.email,
            totalShippedUnits: Number(s.totalShippedUnits) || 0,
            pendingUnits: Math.max(0, (Number(s.totalOrderedUnits) || 0) - (Number(s.totalShippedUnits) || 0)),
            totalBilled: Number(s.totalPayableBDT) || 0,
            totalPaid: Number(s.totalPaidBDT) || 0,
            outstandingDue: Number(s.totalDueBDT) || 0,
            rating: Number(s.rating) || 4.8,
            status: (s.isActive !== false ? 'Active' : 'Review') as any,
          }));
        }
      }
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async createProcurementSupplier(payload: {
    name: string;
    code: string;
    country: string;
    city: string;
    contactPerson?: string;
    phone: string;
    email: string;
    currency?: string;
    bankDetails?: Record<string, any>;
  }) {
    const res = await fetch(`${API_BASE}/procurement/suppliers`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create supplier');
    }
    return this.unwrap(await res.json());
  }

  static async deleteProcurementSupplier(id: string) {
    const res = await fetch(`${API_BASE}/procurement/suppliers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete supplier');
    }
    return this.unwrap(await res.json());
  }

  static async getProcurementShippingAgents() {
    try {
      const res = await fetch(`${API_BASE}/procurement/shipping-agents`, { headers: this.headers() });
      if (res.ok) {
        const raw = this.unwrap(await res.json());
        if (Array.isArray(raw)) {
          return raw.map((a: any) => ({
            id: a.id,
            name: a.name,
            contactPerson: a.contactPerson || 'C&F Logistics Lead',
            phone: a.phone,
            email: a.email,
            clearingPort: (a.mode === 'sea_cargo' ? 'Chattogram Sea Port' : 'Dhaka Airport Cargo') as any,
            ratePerKg: Number(a.baseRatePerKg) || 850,
            totalShipmentsHandled: Number(a.totalShipmentsCount) || 0,
            outstandingClearingDues: Number(a.totalDueBDT) || 0,
          }));
        }
      }
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async createProcurementShippingAgent(payload: {
    name: string;
    code: string;
    contactPerson?: string;
    phone: string;
    email: string;
    mode?: string;
    baseRatePerKg?: number;
    customsHandlingFee?: number;
  }) {
    const res = await fetch(`${API_BASE}/procurement/shipping-agents`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create shipping agent');
    }
    return this.unwrap(await res.json());
  }

  static async deleteProcurementShippingAgent(id: string) {
    const res = await fetch(`${API_BASE}/procurement/shipping-agents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete shipping agent');
    }
    return this.unwrap(await res.json());
  }

  static async getSupplierPortalData(supplierId: string) {
    const res = await fetch(`${API_BASE}/procurement/portal/supplier/${encodeURIComponent(supplierId)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch supplier portal');
    }
    return this.unwrap(await res.json());
  }

  static async supplierDispatchConsignment(payload: {
    supplierId: string;
    poId: string;
    shippingAgentId: string;
    trackingAirwayBill?: string;
    mode?: string;
    quantitySent: number;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/procurement/portal/supplier/dispatch`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to dispatch consignment');
    }
    return this.unwrap(await res.json());
  }

  static async getAgentPortalData(agentId: string) {
    const res = await fetch(`${API_BASE}/procurement/portal/agent/${encodeURIComponent(agentId)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch agent portal');
    }
    return this.unwrap(await res.json());
  }

  static async agentMarkConsignmentReceived(shipmentId: string, notes?: string) {
    const res = await fetch(`${API_BASE}/procurement/portal/agent/mark-received/${encodeURIComponent(shipmentId)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to mark consignment received');
    }
    return this.unwrap(await res.json());
  }

  static async agentUpdateCustomsBatch(payload: {
    shipmentId: string;
    clearedUnits: number;
    totalUnits?: number;
    customsDutyBDT?: number;
    clearingChargeBDT?: number;
    freightChargeBDT?: number;
    status: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/procurement/portal/agent/customs-batch`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update customs clearance');
    }
    return this.unwrap(await res.json());
  }

  static async getPurchaseOrders() {
    try {
      const res = await fetch(`${API_BASE}/procurement/purchase-orders`, { headers: this.headers() });
      if (res.ok) {
        const raw = this.unwrap(await res.json());
        if (Array.isArray(raw)) {
          return raw.map((p: any) => {
            const rawStatus = (p.status || '').toLowerCase();
            let mappedStatus: any = 'Ordered';
            if (rawStatus === 'supplier_preparing') mappedStatus = 'Supplier Preparing';
            else if (rawStatus === 'agent_received') mappedStatus = 'Agent Received';
            else if (rawStatus === 'partially_shipped' || rawStatus === 'in_transit') mappedStatus = 'In Transit';
            else if (rawStatus === 'customs_cleared' || rawStatus === 'received_at_warehouse') mappedStatus = 'Received at Warehouse';
            else if (rawStatus === 'completed' || rawStatus === 'verified_and_stocked') mappedStatus = 'In Inventory';

            const firstItem = p.items && p.items[0];
            const targetModel = firstItem?.modelName || p.targetModel || (
              p.poNumber === 'PO-2026-090' ? 'MacBook Air M2 (8/256GB)' :
              p.poNumber === 'PO-2026-091' ? 'iPhone 13 (128GB Midnight)' :
              p.poNumber === 'PO-2026-092' ? 'Samsung Galaxy S24 Ultra' :
              p.poNumber === 'PO-2026-093' ? 'Google Pixel 8 Pro' :
              p.poNumber === 'PO-2026-089' ? 'iPhone 15 Pro Max (256GB)' :
              'Certified Devices Batch'
            );
            const variant = firstItem ? `${firstItem.storage || '128 GB'} · ${firstItem.color || 'Pristine'}` : (p.variant || 'Grade A+ Pristine');
            const grade = firstItem?.grade || p.grade || 'Grade A+ Pristine (Battery 95%+)';
            const unitPriceForeign = firstItem?.unitPrice || (p.subtotal ? Math.round(p.subtotal / Math.max(1, p.totalUnits)) : 850);
            const poImage = p.imageUrl || (
              targetModel.toLowerCase().includes('macbook') || p.poNumber === 'PO-2026-090'
                ? 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80'
                : targetModel.toLowerCase().includes('13') || p.poNumber === 'PO-2026-091'
                ? 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80'
                : targetModel.toLowerCase().includes('s24') || targetModel.toLowerCase().includes('samsung') || p.poNumber === 'PO-2026-092'
                ? 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80'
                : targetModel.toLowerCase().includes('pixel') || p.poNumber === 'PO-2026-093'
                ? 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=600&q=80'
                : 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80'
            );

            return {
              id: p.id,
              poNumber: p.poNumber,
              supplierId: p.supplierId,
              supplierName: p.supplier?.name || p.supplierName || 'Global Apex Trading LLC',
              orderDate: p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : '2026-10-28',
              targetModel,
              variant,
              grade,
              orderedQty: Number(p.totalUnits) || 0,
              receivedQty: Number(p.receivedUnits) || 0,
              unitPriceForeign: Number(unitPriceForeign) || 0,
              currency: (p.currency || 'USD') as any,
              exchangeRateBDT: Number(p.exchangeRate) || 121.5,
              totalBDT: Number(p.subtotalBDT) || 0,
              paidBDT: Number(p.paidAmountBDT) || 0,
              status: mappedStatus,
              imageUrl: poImage,
              specifications: p.specifications || [
                `${targetModel} Grade A+ Spec`,
                'Inspected with 42-point diagnostic check',
                'OEM battery health strictly >= 92%',
                'Factory sealed packaging and accessories included',
              ],
              notes: p.notes || '',
              items: p.items || [],
            };
          });
        }
      }
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async createPurchaseOrder(payload: {
    supplierId: string;
    currency?: string;
    exchangeRate?: number;
    expectedDeliveryDate?: string;
    notes?: string;
    items: Array<{
      productId?: string;
      modelName: string;
      storage: string;
      color: string;
      grade?: string;
      quantityOrdered: number;
      unitPrice: number;
    }>;
  }) {
    const res = await fetch(`${API_BASE}/procurement/purchase-orders`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create purchase order');
    }
    return this.unwrap(await res.json());
  }

  static async updatePOStatus(id: string, status: string, notes?: string) {
    const res = await fetch(`${API_BASE}/procurement/purchase-orders/${id}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update PO status');
    }
    return this.unwrap(await res.json());
  }

  static async getProcurementShipments() {
    let backendShipments: any[] = [];
    try {
      const res = await fetch(`${API_BASE}/procurement/shipments`, { headers: this.headers() });
      if (res.ok) {
        const raw = this.unwrap(await res.json());
        if (Array.isArray(raw)) {
          return raw.map((s: any) => {
            const rawStatus = (s.status || '').toLowerCase();
            let mappedStatus: any = 'In Transit';
            if (rawStatus === 'agent_received') mappedStatus = 'Departed Origin';
            else if (rawStatus === 'in_transit') mappedStatus = 'In Transit';
            else if (rawStatus === 'customs_hold') mappedStatus = 'Customs Clearance';
            else if (rawStatus === 'customs_cleared') mappedStatus = 'Dispatched to Hub';
            else if (rawStatus === 'verified_and_stocked') mappedStatus = 'Inspected & Received';

            return {
              id: s.id,
              shipmentNumber: s.shipmentNumber,
              poNumber: s.purchaseOrder?.poNumber || s.poId,
              supplierName: s.purchaseOrder?.supplier?.name || 'Global Apex Trading LLC',
              agentName: s.shippingAgent?.name || 'Skyline Express Freight',
              origin: s.origin || (s.purchaseOrder?.currency === 'AED' ? 'Dubai Intl Cargo (DXB)' : s.purchaseOrder?.currency === 'HKD' ? 'Hong Kong Intl Cargo (HKG)' : 'New York JFK Cargo (JFK)'),
              destination: s.destinationLocation?.name || 'Hazrat Shahjalal Intl Cargo (DAC)',
              unitsCount: Number(s.totalUnitsInShipment) || 0,
              estimatedArrival: s.estimatedArrivalDate ? new Date(s.estimatedArrivalDate).toISOString().split('T')[0] : '2026-11-14',
              clearingCostEstBDT: Number(s.totalShippingCostBDT) || ((Number(s.freightChargeBDT) || 0) + (Number(s.customsDutyChargeBDT) || 0) + (Number(s.clearingChargeBDT) || 0)) || 112000,
              status: mappedStatus,
              discrepanciesCount: 0,
              rawShipment: s,
            };
          });
          backendShipments = raw;
        }
      }
    } catch {
      /* fallback to mock */
      /* fallback */
    }
    return null;

    // Merge partner-dispatched and customs-cleared shipments from localStorage
    let localHqShipments: any[] = [];
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('reneoo_hq_inbound_shipments');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) localHqShipments = parsed;
        }
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('reneoo_agent_shipments_')) {
            const agentItems = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(agentItems)) {
              for (const it of agentItems) {
                if (
                  !localHqShipments.some(
                    (x: any) =>
                      x.id === it.id ||
                      (x.trackingAirwayBill && it.trackingAirwayBill && x.trackingAirwayBill === it.trackingAirwayBill)
                  )
                ) {
                  localHqShipments.push(it);
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('Local HQ shipments load note:', e);
      }
    }

    // Combine backend shipments + local partner shipments without duplicates
    const combined = [...localHqShipments];
    for (const b of backendShipments) {
      const exists = combined.some(
        (c) =>
          c.id === b.id ||
          (c.trackingAirwayBill && b.trackingAirwayBill && c.trackingAirwayBill === b.trackingAirwayBill)
      );
      if (!exists) combined.push(b);
    }

    if (combined.length === 0) return null;

    return combined.map((s: any) => {
      const rawStatus = (s.status || '').toLowerCase();
      let mappedStatus: any = 'In Transit';
      if (rawStatus === 'agent_received') mappedStatus = 'Departed Origin';
      else if (rawStatus === 'in_transit' || rawStatus === 'dispatched_by_supplier') mappedStatus = 'In Transit';
      else if (rawStatus === 'customs_hold') mappedStatus = 'Customs Clearance';
      else if (rawStatus === 'customs_cleared' || rawStatus === 'on_going_warehouse') mappedStatus = 'Dispatched to Hub';
      else if (rawStatus === 'verified_and_stocked') mappedStatus = 'Inspected & Received';

      return {
        id: s.id,
        shipmentNumber: s.shipmentNumber,
        poNumber: s.poNumber || s.purchaseOrder?.poNumber || s.poId || 'PO-2026-REF',
        supplierName: s.supplierName || s.purchaseOrder?.supplier?.name || 'Global Apex Trading LLC',
        agentName: s.shippingAgentName || s.shippingAgent?.name || 'Skyline Express Freight',
        origin: s.origin || (s.supplierCity ? `${s.supplierCity} Cargo` : 'Dubai Intl Cargo (DXB)'),
        destination: s.destinationLocation?.name || 'Reneoo Central Hub (House 18, Road 27, Dhanmondi)',
        unitsCount: Number(s.totalUnitsInShipment) || 10,
        estimatedArrival: s.estimatedArrivalDate
          ? new Date(s.estimatedArrivalDate).toISOString().split('T')[0]
          : '2026-11-23',
        clearingCostEstBDT:
          Number(s.totalShippingCostBDT) ||
          (Number(s.freightChargeBDT) || 0) +
            (Number(s.customsDutyChargeBDT) || 75000) +
            (Number(s.clearingChargeBDT) || 15000) ||
          90000,
        status: mappedStatus,
        discrepanciesCount: 0,
        rawShipment: s,
      };
    });
  }

  static async createProcurementShipment(payload: {
    poId: string;
    shippingAgentId: string;
    trackingAirwayBill?: string;
    mode?: string;
    freightChargeBDT?: number;
    customsDutyChargeBDT?: number;
    clearingChargeBDT?: number;
    estimatedArrivalDate?: string;
    destinationLocationId?: string;
    notes?: string;
    items: Array<{
      poItemId: string;
      quantitySent: number;
    }>;
  }) {
    const res = await fetch(`${API_BASE}/procurement/shipments`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create shipment consignment');
    }
    return this.unwrap(await res.json());
  }

  static async updateProcurementShipmentStatus(id: string, status: string, notes?: string) {
    const res = await fetch(`${API_BASE}/procurement/shipments/${id}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update shipment status');
    }
    return this.unwrap(await res.json());
  }

  static async verifyGoodsReceipt(shipmentId: string, payload: {
    receivedBy: string;
    notes?: string;
    scannedUnits: Array<{
      serialNumber: string;
      imei1: string;
      imei2?: string;
      poItemId: string;
      batteryHealth?: number;
      grade?: string;
      retailPrice?: number;
      qcNotes?: string;
    }>;
  }) {
    const res = await fetch(`${API_BASE}/procurement/shipments/${shipmentId}/verify-receipt`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to verify goods receipt');
    }
    return this.unwrap(await res.json());
  }

  static async recordProcurementPayment(payload: {
    payableType: 'supplier' | 'shipping_agent';
    supplierId?: string;
    shippingAgentId?: string;
    poId?: string;
    shipmentId?: string;
    amountBDT: number;
    paymentMethod?: string;
    transactionReference?: string;
    installmentNumber?: number;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/procurement/payments`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to record procurement payment');
    }
    return this.unwrap(await res.json());
  }

  static async getProcurementDiscrepancies(status?: string) {
    try {
      const url = status ? `${API_BASE}/procurement/discrepancies?status=${status}` : `${API_BASE}/procurement/discrepancies`;
      const res = await fetch(url, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return [];
  }

  static async resolveProcurementDiscrepancy(id: string, resolutionNotes: string, status = 'resolved') {
    const res = await fetch(`${API_BASE}/procurement/discrepancies/${id}/resolve`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ resolutionNotes, status }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to resolve discrepancy');
    }
    return this.unwrap(await res.json());
  }

  static async getInventorySummary() {
    try {
      const res = await fetch(`${API_BASE}/inventory/summary`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch inventory summary:', e);
    }
    return null;
  }

  static async getInventoryDevices(filters?: {
    status?: string;
    locationId?: string;
    productId?: string;
    grade?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    try {
      const params = new URLSearchParams();
      if (filters?.status && filters.status !== 'All') params.set('status', filters.status);
      if (filters?.locationId && filters.locationId !== 'All') params.set('locationId', filters.locationId);
      if (filters?.productId) params.set('productId', filters.productId);
      if (filters?.grade && filters.grade !== 'All') params.set('grade', filters.grade);
      if (filters?.search) params.set('search', filters.search);
      if (filters?.limit) params.set('limit', String(filters.limit));
      if (filters?.offset) params.set('offset', String(filters.offset));

      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/inventory/devices${queryStr}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch inventory devices:', e);
    }
    return null;
  }

  static async scanDeviceLookup(barcode: string) {
    const res = await fetch(`${API_BASE}/inventory/scan/${encodeURIComponent(barcode.trim())}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'No device found matching barcode / IMEI');
    }
    return this.unwrap(await res.json());
  }

  static async getDeviceById(id: string) {
    const res = await fetch(`${API_BASE}/inventory/devices/${encodeURIComponent(id)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch device profile');
    }
    return this.unwrap(await res.json());
  }

  static async intakeDeviceUnit(payload: {
    productId: string;
    modelName: string;
    serialNumber: string;
    imei1: string;
    imei2?: string;
    storage: string;
    color: string;
    grade: string;
    batteryHealth?: number;
    batteryCycles?: number;
    purchaseCost: number;
    freightCost?: number;
    customsCost?: number;
    retailPrice: number;
    currentLocationId: string;
    supplierName?: string;
    batchNumber?: string;
    qcPassed?: boolean;
    qcNotes?: string;
  }) {
    const res = await fetch(`${API_BASE}/inventory/devices/intake`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to intake device unit');
    }
    return this.unwrap(await res.json());
  }

  static async updateDeviceStatus(id: string, status: string, notes?: string, performedBy?: string) {
    const res = await fetch(`${API_BASE}/inventory/devices/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, notes, performedBy }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update device status');
    }
    return this.unwrap(await res.json());
  }

  static async getInventoryLocations() {
    try {
      const res = await fetch(`${API_BASE}/inventory/locations`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch inventory locations:', e);
    }
    return null;
  }

  static async getInventoryTransfers() {
    try {
      const res = await fetch(`${API_BASE}/inventory/transfers`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch inventory transfers:', e);
    }
    return null;
  }

  static async createStockTransfer(payload: {
    fromLocationId: string;
    toLocationId: string;
    deviceUnitIds: string[];
    initiatedBy: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/inventory/transfers`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to initiate stock transfer');
    }
    return this.unwrap(await res.json());
  }

  static async receiveStockTransfer(transferId: string, payload: {
    receivedBy: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/inventory/transfers/${encodeURIComponent(transferId)}/receive`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to receive stock transfer');
    }
    return this.unwrap(await res.json());
  }

  static async performStockAudit(payload: {
    locationId: string;
    auditedBy: string;
    scannedSerialsOrImeis: string[];
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/inventory/audits`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to submit stock audit');
    }
    return this.unwrap(await res.json());
  }

  static async getWholesaleSummary() {
    try {
      const res = await fetch(`${API_BASE}/wholesale/summary`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch wholesale summary:', e);
    }
    return null;
  }

  static async getWholesaleLeads(status?: string, search?: string) {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'All') params.set('status', status);
      if (search) params.set('search', search);
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/wholesale/leads${queryStr}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async getWholesaleLeadById(id: string) {
    const res = await fetch(`${API_BASE}/wholesale/leads/${encodeURIComponent(id)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch lead details');
    }
    return this.unwrap(await res.json());
  }

  static async createWholesaleLead(payload: {
    companyName: string;
    contactPerson: string;
    phone: string;
    email: string;
    requestedModels: Array<{
      modelName: string;
      quantity: number;
      storage?: string;
      targetPrice?: number;
    }>;
    estimatedBudgetBDT?: number;
    notes?: string;
    source?: string;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/leads`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create wholesale lead');
    }
    return this.unwrap(await res.json());
  }

  static async updateWholesaleLeadStatus(id: string, status: string, assignedTo?: string, notes?: string) {
    const res = await fetch(`${API_BASE}/wholesale/leads/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, assignedTo, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update lead status');
    }
    return this.unwrap(await res.json());
  }

  static async logWholesaleLeadActivity(id: string, payload: {
    type: string;
    performedBy: string;
    description: string;
    nextAction?: string;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/leads/${encodeURIComponent(id)}/activities`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to log lead activity');
    }
    return this.unwrap(await res.json());
  }

  static async getWholesaleBuyers() {
    try {
      const res = await fetch(`${API_BASE}/wholesale/buyers`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch wholesale buyers:', e);
    }
    return null;
  }

  static async getWholesaleBuyerById(id: string) {
    const res = await fetch(`${API_BASE}/wholesale/buyers/${encodeURIComponent(id)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch buyer profile');
    }
    return this.unwrap(await res.json());
  }

  static async createWholesaleBuyer(payload: {
    companyName: string;
    tradeLicenseNo?: string;
    tinNumber?: string;
    contactPerson: string;
    phone: string;
    email: string;
    address?: string;
    city?: string;
    creditLimitBDT?: number;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/buyers`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to register wholesale buyer');
    }
    return this.unwrap(await res.json());
  }

  static async getWholesalePriceTiers(productId?: string) {
    try {
      const url = productId ? `${API_BASE}/wholesale/price-tiers?productId=${encodeURIComponent(productId)}` : `${API_BASE}/wholesale/price-tiers`;
      const res = await fetch(url, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch price tiers:', e);
    }
    return null;
  }

  static async getWholesaleQuotations(status?: string) {
    try {
      const url = status && status !== 'All' ? `${API_BASE}/wholesale/quotations?status=${status}` : `${API_BASE}/wholesale/quotations`;
      const res = await fetch(url, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch wholesale quotations:', e);
    }
    return null;
  }

  static async createWholesaleQuotation(payload: {
    leadId?: string;
    buyerId?: string;
    companyName: string;
    contactPerson: string;
    phone: string;
    email: string;
    validUntil?: string;
    discountBDT?: number;
    paymentTerms?: string;
    deliveryLeadTime?: string;
    warrantyTerms?: string;
    notes?: string;
    preparedBy: string;
    items: Array<{
      productId?: string;
      modelName: string;
      storage: string;
      grade?: string;
      quantity: number;
      unitPriceBDT: number;
    }>;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/quotations`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create quotation');
    }
    return this.unwrap(await res.json());
  }

  static async convertQuotationToOrder(id: string, payload?: {
    deliveryAddress?: string;
    assignedWarehouseId?: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/quotations/${encodeURIComponent(id)}/convert-to-order`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to convert quotation to order');
    }
    return this.unwrap(await res.json());
  }

  static async getWholesaleOrders(status?: string) {
    try {
      const url = status && status !== 'All' ? `${API_BASE}/wholesale/orders?status=${status}` : `${API_BASE}/wholesale/orders`;
      const res = await fetch(url, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch (e) {
      console.warn('Failed to fetch wholesale orders:', e);
    }
    return null;
  }

  static async getWholesaleOrderById(id: string) {
    const res = await fetch(`${API_BASE}/wholesale/orders/${encodeURIComponent(id)}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch order details');
    }
    return this.unwrap(await res.json());
  }

  static async updateWholesaleOrderStatus(id: string, status: string, notes?: string) {
    const res = await fetch(`${API_BASE}/wholesale/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update order status');
    }
    return this.unwrap(await res.json());
  }

  static async recordWholesalePayment(payload: {
    buyerId: string;
    orderId: string;
    amountBDT: number;
    paymentMethod?: string;
    transactionReference?: string;
    receivedBy: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/wholesale/payments`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to record wholesale payment');
    }
    return this.unwrap(await res.json());
  }

  static async getRetailSales() {
    try {
      const res = await fetch(`${API_BASE}/retail/sales`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async checkoutPosSale(payload: {
    sessionId?: string;
    locationId?: string;
    cashierId?: string;
    customerName: string;
    customerPhone: string;
    customerId?: string;
    barcodeOrSerial: string;
    discountBDT?: number;
    loyaltyPointsToRedeem?: number;
    vatBDT?: number;
    paymentMethod: 'cash' | 'card' | 'bkash' | 'nagad' | 'split';
    paymentReference?: string;
  }) {
    const res = await fetch(`${API_BASE}/retail/pos/checkout`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to process POS checkout');
    }
    return this.unwrap(await res.json());
  }

  static async getPosSessions(status?: 'open' | 'closed') {
    try {
      const url = status ? `${API_BASE}/retail/pos/sessions?status=${status}` : `${API_BASE}/retail/pos/sessions`;
      const res = await fetch(url, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async openPosSession(payload: {
    locationId: string;
    cashierId: string;
    cashierName: string;
    openingCashBDT: number;
  }) {
    const res = await fetch(`${API_BASE}/retail/pos/sessions/open`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to open POS session');
    }
    return this.unwrap(await res.json());
  }

  static async closePosSession(id: string, payload: { closingCashBDT: number; notes?: string }) {
    const res = await fetch(`${API_BASE}/retail/pos/sessions/${id}/close`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to close POS session');
    }
    return this.unwrap(await res.json());
  }

  static async getAccountingSummary() {
    try {
      const res = await fetch(`${API_BASE}/accounting/summary`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async getAccountingAccounts(category?: string) {
    try {
      const q = category ? `?category=${encodeURIComponent(category)}` : '';
      const res = await fetch(`${API_BASE}/accounting/accounts${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createAccountingAccount(payload: {
    code: string;
    name: string;
    category: string;
    subCategory: string;
    normalBalance: string;
    currentBalanceBDT?: number;
    description?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/accounts`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create GL account');
    }
    return this.unwrap(await res.json());
  }

  static async updateAccountingAccount(
    id: string,
    payload: { name?: string; subCategory?: string; description?: string; isActive?: boolean },
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update GL account');
    }
    return this.unwrap(await res.json());
  }

  static async getAccountingJournalEntries(referenceType?: string, fromDate?: string, toDate?: string) {
    try {
      const params = new URLSearchParams();
      if (referenceType && referenceType !== 'all') params.set('referenceType', referenceType);
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      params.set('limit', '150');
      const res = await fetch(`${API_BASE}/accounting/journal-entries?${params.toString()}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createJournalEntry(payload: {
    referenceType: string;
    referenceId?: string;
    narration: string;
    postedBy?: string;
    lines: { accountId: string; debitBDT?: number; creditBDT?: number; description?: string }[];
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/journal-entries`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to post journal entry');
    }
    return this.unwrap(await res.json());
  }

  static async reverseJournalEntry(id: string, postedBy = 'Finance Controller') {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/journal-entries/${encodeURIComponent(id)}/reverse`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ postedBy }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to reverse journal entry');
    }
    return this.unwrap(await res.json());
  }

  static async getBankAccounts() {
    try {
      const res = await fetch(`${API_BASE}/accounting/bank-accounts`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createBankAccount(payload: {
    accountName: string;
    accountNumber: string;
    bankName: string;
    branch?: string;
    accountType: string;
    glAccountId?: string;
    currentBalanceBDT?: number;
    routingNumber?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/bank-accounts`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create bank account');
    }
    return this.unwrap(await res.json());
  }

  static async createBankTransfer(payload: {
    fromBankAccountId: string;
    toBankAccountId: string;
    amountBDT: number;
    narration?: string;
    referenceId?: string;
    postedBy?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/bank-transfers`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to transfer funds');
    }
    return this.unwrap(await res.json());
  }

  static async reconcileBankAccount(
    id: string,
    payload: {
      statementBalanceBDT: number;
      notes?: string;
      postAdjustmentEntry?: boolean;
      adjustmentAccountId?: string;
    },
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/bank-accounts/${encodeURIComponent(id)}/reconcile`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to reconcile account');
    }
    return this.unwrap(await res.json());
  }

  static async getProfitAndLossReport(fromDate?: string, toDate?: string, periodLabel?: string) {
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      if (periodLabel) params.set('periodLabel', periodLabel);
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/accounting/reports/profit-loss${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getBalanceSheetReport() {
    try {
      const res = await fetch(`${API_BASE}/accounting/reports/balance-sheet`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getTrialBalanceReport() {
    try {
      const res = await fetch(`${API_BASE}/accounting/reports/trial-balance`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getCashFlowReport() {
    try {
      const res = await fetch(`${API_BASE}/accounting/reports/cash-flow`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getTaxVatReport() {
    try {
      const res = await fetch(`${API_BASE}/accounting/reports/tax-vat`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createTaxSetting(payload: {
    taxName: string;
    ratePercent: number;
    taxType: string;
    isRecoverable?: boolean;
    appliesTo?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/tax-settings`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create tax rule');
    }
    return this.unwrap(await res.json());
  }

  static async updateTaxSetting(
    id: string,
    payload: { taxName?: string; ratePercent?: number; isRecoverable?: boolean; appliesTo?: string; isActive?: boolean },
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/accounting/tax-settings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update tax rule');
    }
    return this.unwrap(await res.json());
  }

  static async getHrSummary() {
    try {
      const res = await fetch(`${API_BASE}/hr/summary`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getHrEmployees(department?: string, status?: string) {
    try {
      const params = new URLSearchParams();
      if (department) params.set('department', department);
      if (status) params.set('status', status);
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/hr/employees${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async createHrEmployee(payload: {
    employeeCode: string;
    name: string;
    email: string;
    phone: string;
    department: string;
    designation: string;
    joiningDate: string;
    basicSalaryBDT: number;
    housingAllowanceBDT?: number;
    transportAllowanceBDT?: number;
    salesTargetUnits?: number;
    commissionRatePerUnitBDT?: number;
    bankAccountNumber?: string;
    bankName?: string;
    photoUrl?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/employees`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create employee');
    }
    return this.unwrap(await res.json());
  }

  static async updateHrEmployee(
    id: string,
    payload: {
      designation?: string;
      department?: string;
      phone?: string;
      basicSalaryBDT?: number;
      housingAllowanceBDT?: number;
      transportAllowanceBDT?: number;
      salesTargetUnits?: number;
      commissionRatePerUnitBDT?: number;
      bankAccountNumber?: string;
      bankName?: string;
      status?: string;
      photoUrl?: string;
    },
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/employees/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update employee');
    }
    return this.unwrap(await res.json());
  }

  static async deleteHrEmployee(id: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/employees/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete employee');
    }
    return this.unwrap(await res.json());
  }

  static async getHrPayslips(month?: string) {
    try {
      const q = month ? `?month=${encodeURIComponent(month)}` : '';
      const res = await fetch(`${API_BASE}/hr/payslips${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async runHrPayroll(month: string, autoPostToAccounting = true, payoutAccountId = 'acc_1020') {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/payroll/run`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ month, autoPostToAccounting, payoutAccountId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to run monthly payroll');
    }
    return this.unwrap(await res.json());
  }

  static async getHrAttendance(employeeId?: string) {
    try {
      const q = employeeId ? `?employeeId=${encodeURIComponent(employeeId)}` : '';
      const res = await fetch(`${API_BASE}/hr/attendance${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async recordHrAttendance(payload: {
    employeeId: string;
    status: string;
    overtimeHours?: number;
    notes?: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/attendance`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to log attendance');
    }
    return this.unwrap(await res.json());
  }

  static async getHrLeaves(status?: string) {
    try {
      const q = status ? `?status=${encodeURIComponent(status)}` : '';
      const res = await fetch(`${API_BASE}/hr/leaves${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createHrLeave(payload: {
    employeeId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/leaves`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to submit leave request');
    }
    return this.unwrap(await res.json());
  }

  static async updateHrLeaveStatus(id: string, status: 'approved' | 'rejected', approvedBy: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/hr/leaves/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ status, approvedBy }),
    });
    if (!res.ok) throw new Error('Failed to update leave request');
    return this.unwrap(await res.json());
  }

  static async getHrPerformance() {
    try {
      const res = await fetch(`${API_BASE}/hr/performance/recommendations`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }


  static async getAuditLogs() {
    try {
      const res = await fetch(`${API_BASE}/rbac/audit-logs`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async getRbacRoles() {
    try {
      const res = await fetch(`${API_BASE}/rbac/roles`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async getRbacPermissions() {
    try {
      const res = await fetch(`${API_BASE}/rbac/permissions`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async createRbacRole(payload: {
    name: string;
    code: string;
    description?: string;
    permissionIds?: string[];
  }) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/rbac/roles`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to create role');
    }
    return this.unwrap(await res.json());
  }

  static async updateRbacRole(
    id: string,
    payload: { name?: string; description?: string; permissionIds?: string[] },
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/rbac/roles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update role');
    }
    return this.unwrap(await res.json());
  }

  static async deleteRbacRole(id: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/rbac/roles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete role');
    }
    return this.unwrap(await res.json());
  }

  static async assignRbacUserRole(
    userId: string,
    roleId: string,
    userName?: string,
    userEmail?: string,
  ) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/rbac/assign-role`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ userId, roleId, userName, userEmail }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to assign role');
    }
    return this.unwrap(await res.json());
  }

  static async unassignRbacUserRole(userId: string, roleId: string) {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/rbac/unassign-role`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ userId, roleId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to remove user from role');
    }
    return this.unwrap(await res.json());
  }

  static async getRbacAssignments(roleId?: string) {
    try {
      const q = roleId ? `?roleId=${encodeURIComponent(roleId)}` : '';
      const res = await fetch(`${API_BASE}/rbac/assignments${q}`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return [];
  }

  static async getRmaRecords() {
    try {
      const res = await fetch(`${API_BASE}/rma`, { headers: this.headers() });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback to mock */
    }
    return null;
  }

  static async getRmaOverview(): Promise<{ requests: any[]; supplierBatches: any[] } | null> {
    try {
      const res = await this.fetchWithAuth(`${API_BASE}/rma`);
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async getCustomerRmaRequests(status?: string): Promise<any[]> {
    try {
      const url = status ? `${API_BASE}/rma/requests?status=${encodeURIComponent(status)}` : `${API_BASE}/rma/requests`;
      const res = await this.fetchWithAuth(url);
      if (res.ok) return this.unwrap(await res.json()) || [];
    } catch {
      /* fallback */
    }
    return [];
  }

  static async createCustomerRma(dto: {
    serialNumber: string;
    customerName: string;
    customerPhone: string;
    reason: string;
    orderId?: string;
    notes?: string;
  }): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/rma/requests`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create RMA return request');
    }
    return this.unwrap(await res.json());
  }

  static async inspectCustomerRma(
    id: string,
    dto: {
      conditionInspected: string;
      actionType: string;
      refundAmountBDT?: number;
      replacementDeviceUnitId?: string;
      notes?: string;
    },
  ): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/rma/requests/${encodeURIComponent(id)}/inspect`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to inspect RMA return request');
    }
    return this.unwrap(await res.json());
  }

  static async updateRmaStatus(id: string, status: string, notes?: string): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/rma/requests/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update RMA status');
    }
    return this.unwrap(await res.json());
  }

  static async getSupplierRmaBatches(): Promise<any[]> {
    try {
      const res = await this.fetchWithAuth(`${API_BASE}/rma/supplier-batches`);
      if (res.ok) return this.unwrap(await res.json()) || [];
    } catch {
      /* fallback */
    }
    return [];
  }

  static async createSupplierRmaBatch(dto: {
    supplierId: string;
    totalUnits: number;
    totalClaimValueBDT: number;
    creditNoteReference?: string;
    shippingAgentId?: string;
    awbNumber?: string;
  }): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/rma/supplier-batches`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create supplier RMA batch');
    }
    return this.unwrap(await res.json());
  }

  static async updateSupplierRmaBatch(
    id: string,
    dto: { status?: string; awbNumber?: string; creditNoteReference?: string; shippingAgentId?: string },
  ): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/rma/supplier-batches/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update supplier RMA batch');
    }
    return this.unwrap(await res.json());
  }

  static async getNotificationsHistory(channel?: string, recipient?: string): Promise<any[]> {
    try {
      const params = new URLSearchParams();
      if (channel) params.append('channel', channel);
      if (recipient) params.append('recipient', recipient);
      const url = `${API_BASE}/notifications/history${params.toString() ? '?' + params.toString() : ''}`;
      const res = await this.fetchWithAuth(url);
      if (res.ok) return this.unwrap(await res.json()) || [];
    } catch {
      /* fallback */
    }
    return [];
  }

  static async sendNotification(dto: {
    recipient: string;
    channel: 'sms' | 'whatsapp' | 'email';
    templateCode: string;
    title?: string;
    content?: string;
    variables?: Record<string, string>;
    referenceType?: string;
    referenceId?: string;
  }): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/notifications/send`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to send notification');
    }
    return this.unwrap(await res.json());
  }

  static async getNotificationTemplates(): Promise<any[]> {
    try {
      const res = await this.fetchWithAuth(`${API_BASE}/notifications/templates`);
      if (res.ok) return this.unwrap(await res.json()) || [];
    } catch {
      /* fallback */
    }
    return [];
  }

  // Analytics & Users / Customers
  static async getAnalyticsOverview(): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/analytics/overview`);
    if (!res.ok) throw new Error('Failed to fetch analytics overview');
    return this.unwrap(await res.json());
  }

  static async getTopSellingModels(): Promise<any> {
    const res = await this.fetchWithAuth(`${API_BASE}/analytics/top-selling`);
    if (!res.ok) throw new Error('Failed to fetch top selling models');
    return this.unwrap(await res.json());
  }

  static async getUsers(): Promise<any[]> {
    const res = await this.fetchWithAuth(`${API_BASE}/users`);
    if (!res.ok) throw new Error('Failed to fetch users');
    return this.unwrap(await res.json());
  }






  

  




  /* ------------------------------------------------------------ TRADE-IN APPRAISAL DELETE */
  static async deleteTradeInAppraisal(id: string): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/retail/trade-in/appraisals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to delete trade-in appraisal');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  /* ------------------------------------------------------------ WARRANTY & LONGEVITY */
  static async getWarrantyRecords(params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ records: any[]; summary: any; total: number }> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));

    const res = await fetch(`${API_BASE}/servicing/warranty/records?${query.toString()}`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to fetch warranty records');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async createWarrantyRecord(dto: {
    serialNumber: string;
    modelName: string;
    customerName: string;
    customerPhone: string;
    warrantyMonths?: number;
    deviceUnitId?: string;
    orderId?: string;
  }): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/warranty/records`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to issue warranty certificate');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async updateWarrantyRecord(
    id: string,
    dto: { status?: string; warrantyMonths?: number; extendMonths?: number },
  ): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/warranty/records/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update warranty record');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async getWarrantyClaims(params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<any[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', String(params.limit));

    const res = await fetch(`${API_BASE}/servicing/warranty/claims?${query.toString()}`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to fetch warranty claims');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async fileWarrantyClaim(dto: {
    serialNumber: string;
    ticketId?: string;
    claimType: string;
    coverageAmountBDT: number;
    resolvedBy: string;
    notes?: string;
  }): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/warranty/claims`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to file warranty claim');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async updateWarrantyClaim(
    id: string,
    dto: { status?: string; rejectionReason?: string; coverageAmountBDT?: number; notes?: string },
  ): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/servicing/warranty/claims/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update warranty claim');
    }
    const json = await res.json();
    return this.unwrap(json);
  }

  static async checkWarrantyStatus(serialNumber: string): Promise<any> {
    const res = await fetch(`${API_BASE}/servicing/warranty/check/${encodeURIComponent(serialNumber.trim())}`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to check warranty status');
    const json = await res.json();
    return this.unwrap(json);
  }

  static async getLongevityAnalytics(): Promise<any> {
    const res = await fetch(`${API_BASE}/servicing/analytics/longevity`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error('Failed to fetch longevity analytics');
    const json = await res.json();
    return this.unwrap(json);
  }

  /* ------------------------------------------------------------ LOYALTY & REFERRALS */
  static async getLoyaltyMembers(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/growth/loyalty/members`, {
        headers: this.headers(),
      });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async enrollLoyaltyMember(dto: {
    name: string;
    phone: string;
    email?: string;
    tier?: string;
    initialPoints?: number;
    referredByCode?: string;
  }): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/loyalty/enroll`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to enroll loyalty member');
    }
    return this.unwrap(await res.json());
  }

  static async adjustLoyaltyPoints(dto: {
    accountId: string;
    points: number;
    reason: string;
    type?: string;
    referenceId?: string;
  }): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/loyalty/adjust-points`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to adjust points');
    }
    return this.unwrap(await res.json());
  }

  static async getLoyaltyTransactions(accountId?: string): Promise<any[]> {
    try {
      const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
      const res = await fetch(`${API_BASE}/growth/loyalty/transactions${q}`, {
        headers: this.headers(),
      });
      if (res.ok) return this.unwrap(await res.json()) || [];
    } catch {
      /* fallback */
    }
    return [];
  }

  static async getLoyaltyReferrals(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/growth/loyalty/referrals`, {
        headers: this.headers(),
      });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async redeemLoyaltyVoucher(accountId: string, points: number): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/loyalty/redeem-voucher`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ accountId, points }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to redeem voucher');
    }
    return this.unwrap(await res.json());
  }

  static async getLoyaltySettings(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/growth/loyalty/settings`, {
        headers: this.headers(),
      });
      if (res.ok) return this.unwrap(await res.json());
    } catch {
      /* fallback */
    }
    return null;
  }

  static async updateLoyaltySettings(settings: any): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/loyalty/settings`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update loyalty settings');
    }
    return this.unwrap(await res.json());
  }

  /* ------------------------------------------------------------ AI SALES ASSISTANT */
  static async getAiSalesConversations(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/growth/ai-sales/conversations`, {
        headers: this.headers(),
      });
      if (!res.ok) return [];
      return this.unwrap(await res.json()) || [];
    } catch {
      return [];
    }
  }

  static async getAiSalesSettings(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/growth/ai-sales/settings`, {
        headers: this.headers(),
      });
      if (!res.ok) return null;
      return this.unwrap(await res.json());
    } catch {
      return null;
    }
  }

  static async updateAiSalesSettings(settings: any): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/ai-sales/settings`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update AI sales settings');
    }
    return this.unwrap(await res.json());
  }

  static async testAiSalesChat(query: string, sessionId?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/growth/ai-sales/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, sessionId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to query AI sales assistant');
    }
    return this.unwrap(await res.json());
  }

  static async updateAiConversationFeedback(id: string, feedback: string): Promise<any> {
    await this.ensureAuthenticated();
    const res = await fetch(`${API_BASE}/growth/ai-sales/conversations/${encodeURIComponent(id)}/feedback`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify({ feedback }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message?.[0] || err?.message || 'Failed to update conversation feedback');
    }
    return this.unwrap(await res.json());
  }
}
