import { api } from '@/utils/api';
import { getBase64 } from '@/utils/fileToBase64';

// Warnings service: send warnings to users
export async function sendWarning(userId, warningData, imageFile = null) {
  if (!userId) throw new Error('userId is required');
  if (!warningData || !warningData.type || !warningData.content) {
    throw new Error('warningData with type and content is required');
  }

  try {
    // Prepare the payload
    const payload = {
      type: warningData.type,
      content: warningData.content,
    };

    // Convert image to base64 if provided
    if (imageFile) {
      payload.img_moderation = await getBase64(imageFile);
    }

    const { data } = await api.post(`/admin/users/${userId}/warning`, payload);
    return data?.data || data;
  } catch (error) {
    const message = error?.response?.data?.message || error?.message || 'Error al enviar advertencia';
    throw new Error(message);
  }
}

export default {
  sendWarning,
};
