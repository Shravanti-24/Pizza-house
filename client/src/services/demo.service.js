import api from './api';

export function fetchDemoStatus() {
  return api.get('/demo/status');
}

export function demoLogin(role) {
  return api.post('/demo/login', { role });
}
