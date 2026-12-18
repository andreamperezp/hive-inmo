import { useState, useEffect, useCallback } from 'react';
import { api } from '@/utils/api';

/**
 * Hook to fetch admin subscription payment history with pagination
 * @param {string} userId - User ID to fetch history for
 * @param {number} initialPage - Initial page number (default: 1)
 * @returns {Object} { data, loading, error, refetch, nextPage, prevPage, currentPage, totalPages }
 */
export function useSubscriptionHistory(userId, initialPage = 1) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(initialPage);

  const fetchHistory = useCallback(async (page) => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/admin/subscriptions/${userId}/history?page=${page}&limit=3`);
      setData(response.data);
    } catch (err) {
      setError(err);
      console.error('Error fetching subscription history:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const nextPage = () => {
    if (data && currentPage < data.pagination.pages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      fetchHistory(newPage);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
      fetchHistory(newPage);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchHistory(currentPage);
    }
  }, [fetchHistory, currentPage, userId]);

  return {
    data,
    loading,
    error,
    refetch: () => fetchHistory(currentPage),
    nextPage,
    prevPage,
    currentPage,
    totalPages: data?.pagination?.pages || 1,
  };
}
