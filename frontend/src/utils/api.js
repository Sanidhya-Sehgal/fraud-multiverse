import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 15000 })

export const analyzeQuery = (query, type = null) =>
  api.post('/analyze', { query, type }).then(r => r.data)

export const analyzeMessage = (message) =>
  api.post('/analyze/message', { message }).then(r => r.data)

export const reportFraud = (query, type, reason) =>
  api.post('/report', { query, type, reason }).then(r => r.data)

export const getStats = () =>
  api.get('/stats').then(r => r.data)

export const checkHealth = () =>
  api.get('/health').then(r => r.data)
