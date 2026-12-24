import axios from 'axios';

const API_BASE = '/api/applications';

export const getApplications = async (params = {}) => {
  const res = await axios.get(`${API_BASE}/`, { params });
  return res.data.data;
};

export const getApplication = async (id) => {
  const res = await axios.get(`${API_BASE}/${id}`);
  return res.data.data;
};

export const createApplication = async (data) => {
  const res = await axios.post(`${API_BASE}`, data);
  return res.data.data;
};

export const updateApplication = async (id, data) => {
  const res = await axios.put(`${API_BASE}/${id}`, data);
  return res.data.data;
};

export const deleteApplication = async (id) => {
  const res = await axios.delete(`${API_BASE}/${id}`);
  return res.data;
};

export const getStats = async () => {
  const res = await axios.get(`${API_BASE}/stats`);
  return res.data.data;
};
