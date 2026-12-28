import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000'
});

api.interceptors.request.use(config => {
  // এখানে আপনার ডাইনামিক টেন্যান্ট আইডি বসবে
  config.headers['Tenant-ID'] = 'shop_123'; 
  return config;
}, error => {
  return Promise.reject(error);
});

export default api;