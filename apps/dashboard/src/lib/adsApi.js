import axios from 'axios';
import { ADS_API_URL, ADS_API_KEY } from '@/constants/ads';

const baseConfig = {
  baseURL: ADS_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': ADS_API_KEY,
  },
  withCredentials: true,
};

const adsApi = axios.create(baseConfig);

export default adsApi;










