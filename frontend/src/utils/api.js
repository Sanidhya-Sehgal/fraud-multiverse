import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 20000,
})

export const analyzeNode = (id) =>
  api.post('/analyze', { id }).then(r => r.data)

export const scanMessage = (message) =>
  api.post('/message-scan', { message }).then(r => r.data)

export const checkHealth = () =>
  api.get('/health').then(r => r.data)
