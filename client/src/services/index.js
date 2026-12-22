import api from './api.js';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  updateProfile: (payload) => api.patch('/auth/profile', payload).then((r) => r.data.data),
  changePassword: (payload) => api.patch('/auth/password', payload).then((r) => r.data),
  deleteAccount: (payload) => api.delete('/auth/account', { data: payload }).then((r) => r.data),
};

export const prefApi = {
  get: () => api.get('/preferences').then((r) => r.data.data.preferences),
  update: (payload) => api.patch('/preferences', payload).then((r) => r.data.data.preferences),
};

export const dashboardApi = {
  getSummary: () => api.get('/dashboard').then((r) => r.data.data),
};

export const subjectApi = {
  list: (params = {}) => api.get('/subjects', { params }).then((r) => r.data.data.subjects),
  get: (id) => api.get(`/subjects/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/subjects', payload).then((r) => r.data.data.subject),
  update: (id, payload) => api.patch(`/subjects/${id}`, payload).then((r) => r.data.data.subject),
  remove: (id) => api.delete(`/subjects/${id}`).then((r) => r.data),
  addModule: (id, name) => api.post(`/subjects/${id}/modules`, { name }).then((r) => r.data.data.subject),
  removeModule: (id, moduleId) =>
    api.delete(`/subjects/${id}/modules/${moduleId}`).then((r) => r.data.data.subject),
  addTopic: (id, payload) => api.post(`/subjects/${id}/topics`, payload).then((r) => r.data.data.topic),
  updateTopic: (id, topicId, payload) =>
    api.patch(`/subjects/${id}/topics/${topicId}`, payload).then((r) => r.data.data.topic),
  removeTopic: (id, topicId) => api.delete(`/subjects/${id}/topics/${topicId}`).then((r) => r.data),
};

export const taskApi = {
  list: (params = {}) => api.get('/tasks', { params }).then((r) => r.data.data),
  create: (payload) => api.post('/tasks', payload).then((r) => r.data.data.task),
  update: (id, payload) => api.patch(`/tasks/${id}`, payload).then((r) => r.data.data.task),
  markMissed: (id) => api.post(`/tasks/${id}/miss`).then((r) => r.data.data.task),
  remove: (id) => api.delete(`/tasks/${id}`).then((r) => r.data),
};

export const scheduleApi = {
  get: (weekStartDate) =>
    api.get('/schedules', { params: { weekStartDate } }).then((r) => r.data.data),
  generate: (payload) => api.post('/schedules/generate', payload).then((r) => r.data.data),
  reschedule: (weekStartDate, today) =>
    api.post('/schedules/reschedule', { weekStartDate, today }).then((r) => r.data.data),
  updateSlot: (weekStartDate, slotId, payload) =>
    api.patch(`/schedules/${weekStartDate}/slots/${slotId}`, payload).then((r) => r.data.data),
};

export const sessionApi = {
  list: (params = {}) => api.get('/sessions', { params }).then((r) => r.data.data),
  create: (payload) => api.post('/sessions', payload).then((r) => r.data),
  remove: (id) => api.delete(`/sessions/${id}`).then((r) => r.data),
};

export const assignmentApi = {
  list: (params = {}) => api.get('/assignments', { params }).then((r) => r.data.data.assignments),
  create: (payload) => api.post('/assignments', payload).then((r) => r.data.data.assignment),
  update: (id, payload) =>
    api.patch(`/assignments/${id}`, payload).then((r) => r.data.data.assignment),
  remove: (id) => api.delete(`/assignments/${id}`).then((r) => r.data),
};

export const examApi = {
  list: (params = {}) => api.get('/exams', { params }).then((r) => r.data.data.exams),
  create: (payload) => api.post('/exams', payload).then((r) => r.data.data.exam),
  update: (id, payload) => api.patch(`/exams/${id}`, payload).then((r) => r.data.data.exam),
  remove: (id) => api.delete(`/exams/${id}`).then((r) => r.data),
};

export const noteApi = {
  list: (params = {}) => api.get('/notes', { params }).then((r) => r.data.data),
  create: (payload) => api.post('/notes', payload).then((r) => r.data.data.note),
  update: (id, payload) => api.patch(`/notes/${id}`, payload).then((r) => r.data.data.note),
  remove: (id) => api.delete(`/notes/${id}`).then((r) => r.data),
};

export const analyticsApi = {
  getReport: (params = {}) => api.get('/analytics', { params }).then((r) => r.data.data),
  exportCsv: async (params = {}) => {
    const res = await api.get('/analytics/export/csv', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    const disposition = res.headers['content-disposition'] || '';
    const match = /filename="([^"]+)"/.exec(disposition);
    link.download = match ? match[1] : 'studysync-study-records.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
