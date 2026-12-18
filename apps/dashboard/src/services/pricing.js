import adsApi from '@/lib/adsApi';

function extractData(response) {
  return response?.data?.data ?? response?.data;
}

/**
 * Get pricing positions
 * @returns {Promise<{ message: string; prices: Array<{ position: number; pricePerMinute: number; totalPrice: number | null }> }>}
 */
export async function getPricingPositions() {
  try {
    const { data } = await adsApi.get('/pricing/positions');
    return extractData(data) || data;
  } catch (error) {
    console.error('Error fetching pricing positions:', error);
    throw error;
  }
}

/**
 * Update base price for a position
 * @param {{ adminId: string; positionId: number; basePrice: number }} params
 * @returns {Promise<any>}
 */
export async function updatePositionPrice({ adminId, positionId, basePrice }) {
  try {
    const { data } = await adsApi.patch(
      `/pricing/admin/${adminId}/positions/${positionId}/price`,
      { basePrice }
    );
    return extractData(data) || data;
  } catch (error) {
    console.error('Error updating position price:', error);
    throw error;
  }
}

export default {
  getPricingPositions,
  updatePositionPrice,
};

