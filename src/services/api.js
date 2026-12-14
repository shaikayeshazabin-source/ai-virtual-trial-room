import axiosClient, {
  ApiClientError,
  extractRateLimit,
  getAuthToken,
  setAuthToken,
} from './axiosClient';

export { ApiClientError, getAuthToken, setAuthToken };

function normalizeProduct(p) {
  if (!p) return p;
  return {
    ...p,
    id: p._id || p.id,
    image: p.imageUrl || p.image,
  };
}

export const authService = {
  async register(payload) {
    const { data } = await axiosClient.post('/auth/register', payload);
    if (data.token) setAuthToken(data.token);
    return data;
  },
  async login(email, password) {
    const { data } = await axiosClient.post('/auth/login', { email, password });
    if (data.token) setAuthToken(data.token);
    return data;
  },
  async getMe() {
    const { data } = await axiosClient.get('/auth/me');
    return data;
  },
};

export const userService = {
  async getProfile() {
    const { data } = await axiosClient.get('/users/profile');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await axiosClient.put('/users/profile', payload);
    return data;
  },
  async changePassword(payload) {
    const { data } = await axiosClient.post('/users/change-password', payload);
    return data;
  },
  async uploadImage(file, imageKind = 'user_photo') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('imageKind', imageKind);
    const { data } = await axiosClient.post('/users/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async listImages(imageKind) {
    const { data } = await axiosClient.get('/users/images', {
      params: imageKind ? { imageKind } : undefined,
    });
    return data;
  },
  async deleteImage(id) {
    const { data } = await axiosClient.delete(`/users/images/${id}`);
    return data;
  },
};

export const productService = {
  async list(params = {}) {
    const { data } = await axiosClient.get('/products', { params });
    return {
      ...data,
      items: (data.items || []).map(normalizeProduct),
    };
  },
  async getById(id) {
    const { data } = await axiosClient.get(`/products/${id}`);
    return {
      ...data,
      product: normalizeProduct(data.product),
    };
  },
  async create(payload) {
    const { data } = await axiosClient.post('/products', payload);
    return {
      ...data,
      product: normalizeProduct(data.product),
    };
  },
  async update(id, payload) {
    const { data } = await axiosClient.put(`/products/${id}`, payload);
    return {
      ...data,
      product: normalizeProduct(data.product),
    };
  },
  async remove(id) {
    const { data } = await axiosClient.delete(`/products/${id}`);
    return data;
  },
};

export const measurementService = {
  async get() {
    const { data } = await axiosClient.get('/measurements');
    return data;
  },
  async upsert(payload) {
    const { data } = await axiosClient.put('/measurements', payload);
    return data;
  },
  async scanPhoto(payload) {
    const { data } = await axiosClient.post('/measurements/scan-photo', payload);
    return data;
  },
};

export const sizeService = {
  async recommend(payload) {
    const { data } = await axiosClient.post('/size-recommendation', payload);
    return data;
  },
  async recommendByProductId(productId) {
    const { data } = await axiosClient.get(`/size-recommendation/${productId}`);
    return data;
  },
  async recommendOutfits(payload) {
    const { data } = await axiosClient.post('/size-recommendation/outfits', payload);
    return data;
  },
};

export const tryonService = {
  async getStatus() {
    const { data } = await axiosClient.get('/try-on/status');
    return data;
  },
  async generate({ userImageId, productId, selectedSize, selectedColor, saveSession = false }) {
    const response = await axiosClient.post('/try-on', {
      userImageId,
      productId,
      selectedSize,
      selectedColor,
      saveSession,
    });
    return {
      data: response.data,
      rateLimit: extractRateLimit(response.headers),
    };
  },
  async saveSession(sessionId) {
    const { data } = await axiosClient.patch(`/try-on/${sessionId}/save`);
    return data;
  },
  async getHistory(savedOnly = false) {
    const { data } = await axiosClient.get('/try-on/history', {
      params: { savedOnly },
    });
    return data;
  },
  async deleteSession(sessionId) {
    const { data } = await axiosClient.delete(`/try-on/${sessionId}`);
    return data;
  },
};

export const wishlistService = {
  async get() {
    const { data } = await axiosClient.get('/wishlist');
    return {
      ...data,
      products: (data.products || []).map(normalizeProduct),
    };
  },
  async toggle(productId) {
    const { data } = await axiosClient.post('/wishlist/toggle', { productId });
    return {
      ...data,
      products: (data.products || []).map(normalizeProduct),
    };
  },
  async remove(productId) {
    const { data } = await axiosClient.delete(`/wishlist/${productId}`);
    return data;
  },
};

export const orderService = {
  async create(payload) {
    const { data } = await axiosClient.post('/orders', payload);
    return data;
  },
  async getMyOrders() {
    const { data } = await axiosClient.get('/orders/my-orders');
    return data;
  },
  async getById(id) {
    const { data } = await axiosClient.get(`/orders/${id}`);
    return data;
  },
  async cancel(id) {
    const { data } = await axiosClient.patch(`/orders/${id}/cancel`);
    return data;
  },
};

export const adminService = {
  async getAnalytics() {
    const { data } = await axiosClient.get('/admin/analytics');
    return data;
  },
  async listUsers() {
    const { data } = await axiosClient.get('/admin/users');
    return data;
  },
  async updateUser(id, payload) {
    const { data } = await axiosClient.patch(`/admin/users/${id}`, payload);
    return data;
  },
  async listOrders() {
    const { data } = await axiosClient.get('/admin/orders');
    return data;
  },
  async updateOrderStatus(id, status) {
    const { data } = await axiosClient.patch(`/admin/orders/${id}/status`, { status });
    return data;
  },
};

// Named aliases for clean incremental usage
export const authApi = authService;
export const productsApi = productService;
export const imagesApi = {
  upload: userService.uploadImage,
  list: userService.listImages,
  remove: userService.deleteImage,
};
export const tryonApi = tryonService;
export const measurementsApi = measurementService;
export const sizeApi = sizeService;
