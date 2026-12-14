import { api } from '../api-client';

export interface BusinessDetails {
  displayName: string;
  legalName: string;
  businessType: string;
  gstin?: string;
  pan: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  contactEmail: string;
  contactPhone: string;
}
export const authApi = {
  me: () => api.get('/me').then((r) => r.data),
  requestPhoneOtp: (phone: string) => api.post('/auth/phone/request-otp', { phone }).then((r) => r.data),
  verifyPhoneOtp: (code: string) => api.post('/auth/phone/verify-otp', { code }).then((r) => r.data),
  login: (email: string, password: string) => api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (body: { email: string; password: string; displayName?: string; accountType?: 'INDIVIDUAL' | 'BUSINESS'; business?: BusinessDetails }) =>
    api.post('/auth/register', body).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }).then((r) => r.data),
  forgotPassword: (email: string) => api.post('/auth/password/forgot', { email }).then((r) => r.data),
  resetPassword: (token: string, password: string) => api.post('/auth/password/reset', { token, password }).then((r) => r.data),
};
export const auctionsApi = {
  list: (params?: Record<string, string>) => api.get('/auctions', { params }).then((r) => r.data),
  detail: (id: string) => api.get(`/auctions/${id}`).then((r) => r.data),
  bids: (id: string) => api.get(`/auctions/${id}/bids`).then((r) => r.data),
  search: (q: string) => api.get('/search', { params: { q } }).then((r) => r.data),
  categories: () => api.get('/categories').then((r) => r.data),
  eligibility: (id: string) => api.get(`/auctions/${id}/eligibility`).then((r) => r.data),
  deposit: (id: string, key: string) => api.post(`/auctions/${id}/deposit`, {}, { headers: { 'idempotency-key': key } }).then((r) => r.data),
  bid: (id: string, amountMinor: number, key: string, maxAmountMinor?: number) => api.post(`/auctions/${id}/bids`, { amountMinor, maxAmountMinor }, { headers: { 'idempotency-key': key } }).then((r) => r.data),
  buyNow: (id: string, key: string): Promise<{ orderId: string }> => api.post(`/auctions/${id}/buy-now`, {}, { headers: { 'idempotency-key': key } }).then((r) => r.data),
  watch: (id: string) => api.put(`/auctions/${id}/watch`).then((r) => r.data),
  unwatch: (id: string) => api.delete(`/auctions/${id}/watch`).then((r) => r.data),
};
export interface TopupResponse {
  mode: 'INSTANT' | 'CHECKOUT';
  // INSTANT (simulated):
  availableMinor?: number;
  heldMinor?: number;
  // CHECKOUT (Razorpay):
  orderId?: string;
  amountMinor?: number;
  currency?: string;
  keyId?: string;
}
export const walletApi = {
  get: () => api.get('/me/wallet').then((r) => r.data),
  topup: (amountMinor: number, key: string): Promise<TopupResponse> => api.post('/wallet/topup', { amountMinor }, { headers: { 'idempotency-key': key } }).then((r) => r.data),
  verifyTopup: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => api.post('/wallet/topup/verify', p).then((r) => r.data),
  withdraw: (amountMinor: number, key: string) => api.post('/wallet/withdraw', { amountMinor }, { headers: { 'idempotency-key': key } }).then((r) => r.data),
};
export const ordersApi = {
  list: () => api.get('/orders').then((r) => r.data),
  detail: (id: string) => api.get(`/orders/${id}`).then((r) => r.data),
  pay: (id: string, key: string) => api.post(`/orders/${id}/pay`, {}, { headers: { 'idempotency-key': key } }).then((r) => r.data),
  confirmDelivery: (id: string) => api.post(`/orders/${id}/confirm-delivery`).then((r) => r.data),
  accept: (id: string) => api.post(`/orders/${id}/accept`).then((r) => r.data),
  ship: (id: string, carrier: string, trackingNumber: string) => api.post(`/orders/${id}/shipments`, { carrier, trackingNumber }).then((r) => r.data),
  review: (id: string, rating: number, comment: string) => api.post(`/orders/${id}/reviews`, { rating, comment }).then((r) => r.data),
};
export const sellersApi = {
  publicProfile: (id: string) => api.get(`/users/${id}/public`).then((r) => r.data),
};
export const disputesApi = {
  open: (orderId: string, reason: string, description: string) => api.post(`/orders/${orderId}/disputes`, { reason, description }).then((r) => r.data),
  get: (id: string) => api.get(`/disputes/${id}`).then((r) => r.data),
  message: (id: string, body: string) => api.post(`/disputes/${id}/messages`, { body }).then((r) => r.data),
  respond: (id: string, body: string) => api.post(`/disputes/${id}/respond`, { body }).then((r) => r.data),
};
export const sellerApi = {
  createProduct: (body: Record<string, unknown>) => api.post('/seller/products', body).then((r) => r.data),
  submitProduct: (id: string) => api.post(`/seller/products/${id}/submit`).then((r) => r.data),
  createAuction: (body: Record<string, unknown>) => api.post('/seller/auctions', body).then((r) => r.data),
  submitAuction: (id: string) => api.post(`/seller/auctions/${id}/submit`).then((r) => r.data),
  myProducts: () => api.get('/seller/products').then((r) => r.data),
  myAuctions: () => api.get('/seller/auctions').then((r) => r.data),
  mySales: () => api.get('/seller/sales').then((r) => r.data),
  uploadProductImage: (productId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/seller/products/${productId}/images`, fd).then((r) => r.data);
  },
};
export const sellerOnboardingApi = {
  get: () => api.get('/seller/onboarding').then((r) => r.data),
  save: (body: BusinessDetails) => api.post('/seller/onboarding', body).then((r) => r.data),
  uploadDocument: (docType: string, file: File) => {
    const fd = new FormData();
    fd.append('docType', docType);
    fd.append('file', file);
    return api.post('/seller/onboarding/documents', fd).then((r) => r.data);
  },
  submit: () => api.post('/seller/onboarding/submit').then((r) => r.data),
};
export const adminApi = {
  dashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  reconciliation: () => api.get('/admin/reconciliation').then((r) => r.data),
  listings: (status = 'PENDING_REVIEW') => api.get('/admin/listings', { params: { status } }).then((r) => r.data),
  reviewListing: (id: string, decision: string, reason: string) => api.patch(`/admin/listings/${id}`, { decision, reason }).then((r) => r.data),
  pendingAuctions: () => api.get('/auctions', { params: { status: 'PENDING_APPROVAL' } }).then((r) => r.data),
  approveAuction: (id: string) => api.patch(`/admin/auctions/${id}/approve`).then((r) => r.data),
  sellerApplications: (status = 'PENDING_REVIEW') => api.get('/admin/seller-applications', { params: { status } }).then((r) => r.data),
  sellerApplication: (id: string) => api.get(`/admin/seller-applications/${id}`).then((r) => r.data),
  reviewSellerApplication: (id: string, decision: string, reason: string) => api.patch(`/admin/seller-applications/${id}`, { decision, reason }).then((r) => r.data),
  verifications: (status = 'SUBMITTED') => api.get('/admin/verifications', { params: { status } }).then((r) => r.data),
  reviewVerification: (id: string, decision: string, reason: string) => api.patch(`/admin/verifications/${id}`, { decision, reason }).then((r) => r.data),
  disputes: (status?: string) => api.get('/admin/disputes', { params: status ? { status } : {} }).then((r) => r.data),
  assignDispute: (id: string) => api.patch(`/admin/disputes/${id}/assign`).then((r) => r.data),
  resolveDispute: (id: string, resolution: string, reason: string, amountMinor?: number) => api.patch(`/admin/disputes/${id}/resolve`, { resolution, reason, ...(amountMinor ? { amountMinor } : {}) }).then((r) => r.data),
  // Operations
  users: (params?: Record<string, string>) => api.get('/admin/users', { params }).then((r) => r.data),
  manageUser: (id: string, action: 'SUSPEND' | 'REINSTATE' | 'FORCE_LOGOUT', reason: string) => api.patch(`/admin/users/${id}`, { action, reason }).then((r) => r.data),
  auditLogs: (params?: Record<string, string>) => api.get('/admin/audit-logs', { params }).then((r) => r.data),
  fraudFlags: (status = 'OPEN') => api.get('/admin/fraud-flags', { params: { status } }).then((r) => r.data),
  reviewFraudFlag: (id: string, decision: 'CONFIRMED' | 'DISMISSED', notes: string) => api.patch(`/admin/fraud-flags/${id}`, { decision, notes }).then((r) => r.data),
  featureFlags: () => api.get('/admin/feature-flags').then((r) => r.data),
  setFeatureFlag: (key: string, enabled: boolean) => api.put(`/admin/feature-flags/${key}`, { enabled }).then((r) => r.data),
  settings: (): Promise<Record<string, { value: unknown; description: string }>> => api.get('/admin/settings').then((r) => r.data),
  updateSetting: (key: string, value: unknown, reason: string) => api.put(`/admin/settings/${key}`, { value, reason }).then((r) => r.data),
  downloadReport: async (name: string) => {
    const res = await api.get(`/admin/reports/${name}.csv`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a'); a.href = url; a.download = `${name}.csv`; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  },
};
export const notificationsApi = {
  list: () => api.get('/notifications').then((r) => r.data),
  markAllRead: () => api.post('/notifications/read-all').then((r) => r.data),
  markRead: (id: number) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
};
export const meApi = {
  watchlist: () => api.get('/me/watchlist').then((r) => r.data),
  bids: () => api.get('/me/bids').then((r) => r.data),
  verification: () => api.get('/me/verification').then((r) => r.data),
  // Security — active sessions & two-factor authentication
  sessions: () => api.get('/me/sessions').then((r) => r.data),
  revokeSession: (id: string) => api.delete(`/me/sessions/${id}`).then((r) => r.data),
  startMfa: (): Promise<{ otpauthUri: string; secret: string }> => api.post('/me/mfa').then((r) => r.data),
  confirmMfa: (code: string): Promise<{ enabled: boolean; recoveryCodes: string[] }> => api.post('/me/mfa/confirm', { code }).then((r) => r.data),
  disableMfa: (code: string) => api.delete('/me/mfa', { data: { code } }).then((r) => r.data),
  // Notification preferences
  notificationPreferences: (): Promise<{ preferences: { channel: string; category: string; enabled: boolean }[] }> => api.get('/me/notification-preferences').then((r) => r.data),
  setNotificationPreference: (channel: string, category: string, enabled: boolean) => api.put('/me/notification-preferences', { channel, category, enabled }).then((r) => r.data),
};
export const verificationApi = {
  create: (type: string) => api.post('/verification/requests', { type }).then((r) => r.data),
  uploadDoc: (reqId: string, docType: string, file: File) => {
    const fd = new FormData();
    fd.append('docType', docType);
    fd.append('file', file);
    return api.post(`/verification/requests/${reqId}/documents`, fd).then((r) => r.data);
  },
  submit: (reqId: string) => api.post(`/verification/requests/${reqId}/submit`).then((r) => r.data),
};
