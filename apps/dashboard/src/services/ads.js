import adsApi from '@/lib/adsApi';

function extractData(response) {
  return response?.data?.data ?? response?.data;
}

/**
 * Get all ads (admin)
 * @param {{ adminId: string; page?: number; limit?: number; dateFrom?: string; dateTo?: string; status?: string; paymentStatus?: string; search?: string }} params
 * @returns {Promise<{ ads: Array<any> }>}
 */
export async function getAdminAds({ adminId, page, limit, dateFrom, dateTo, status, paymentStatus, search }) {
  if (!adminId) throw new Error('adminId is required');
  
  const params = {};
  if (page) params.page = page;
  if (limit) params.limit = limit;
  if (dateFrom) params.dateFrom = dateFrom;
  if (dateTo) params.dateTo = dateTo;
  if (status) params.status = status;
  if (paymentStatus) params.paymentStatus = paymentStatus;
  if (search) params.search = search;

  const { data } = await adsApi.get(`/admin/${adminId}`, { params });
  return extractData(data) || data;
}

/**
 * Pausa/cancela un anuncio (admin)
 * @param {{ adId: string | number; clientId: string }} params
 * @returns {Promise<any>}
 */
export async function pauseAd({ adId, clientId }) {
  if (!adId) throw new Error('adId is required');
  if (!clientId) throw new Error('clientId is required');
  
  try {
    const { data } = await adsApi.delete(`/admin/${clientId}/ads/${adId}`);
    return extractData(data) || data;
  } catch (error) {
    console.error('Error pausing ad:', error?.response?.data || error);
    throw error;
  }
}

export default {
  getAdminAds,
  pauseAd,
};

