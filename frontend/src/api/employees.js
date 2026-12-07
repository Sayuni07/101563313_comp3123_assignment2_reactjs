import api from './client';

const FIELDS = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];

// Employee data is always sent as multipart/form-data so a picture can be included
function toFormData(values, file, removePicture) {
  const fd = new FormData();
  FIELDS.forEach((k) => {
    if (values[k] !== undefined && values[k] !== null && values[k] !== '') fd.append(k, values[k]);
  });
  if (file) fd.append('profile_picture', file);
  if (removePicture && !file) fd.append('remove_picture', 'true');
  return fd;
}

export const getEmployees = () => api.get('/emp/employees').then((r) => r.data.employees);

export const searchEmployees = ({ department, position }) => {
  const params = {};
  if (department?.trim()) params.department = department.trim();
  if (position?.trim()) params.position = position.trim();
  return api.get('/emp/employees/search', { params }).then((r) => r.data.employees);
};

export const getEmployee = (id) => api.get(`/emp/employees/${encodeURIComponent(id)}`).then((r) => r.data.employee);

export const createEmployee = ({ values, file }) =>
  api.post('/emp/employees', toFormData(values, file)).then((r) => r.data.employee);

export const updateEmployee = ({ id, values, file, removePicture }) =>
  api
    .put(`/emp/employees/${encodeURIComponent(id)}`, toFormData(values, file, removePicture))
    .then((r) => r.data.employee);

export const deleteEmployee = (id) => api.delete('/emp/employees', { params: { eid: id } });
