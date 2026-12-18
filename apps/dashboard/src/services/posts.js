import { api } from '@/utils/api';

// Posts service: fetching and utilities related to posts
export async function fetchSharedPostById(postId) {
  if (!postId) throw new Error('postId is required');
  const { data } = await api.get(`/posts/${postId}`);
  return data?.data || data;
}

// Update approval status for a post (admin)
// payload example: { status: 'approved' | 'rejected', reason?: string }
export async function updatePostApproval(postId, payload) {
  if (!postId) throw new Error('postId is required');
  if (!payload || !payload.status) throw new Error('payload.status is required');
  const { data } = await api.patch(`/admin/posts/${postId}/approval`, payload);
  return data?.data || data;
}

export default {
  fetchSharedPostById,
  updatePostApproval,
};


