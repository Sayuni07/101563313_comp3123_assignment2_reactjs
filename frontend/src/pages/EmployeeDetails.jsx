import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteEmployee, getEmployee } from '../api/employees';
import { getErrorMessage } from '../api/errors';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, Spinner } from '../components/Status';
import { formatDate, formatSalary, fullName } from '../utils/format';

export const isValidId = (id) => /^[a-f0-9]{24}$/i.test(id || '');

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);

  const query = useQuery({
    queryKey: ['employee', id],
    queryFn: () => getEmployee(id),
    enabled: isValidId(id),
    retry: (count, err) => !err.response && count < 2 // never retry 4xx (403/404)
  });

  const del = useMutation({
    mutationFn: () => deleteEmployee(id),
    onSuccess: () => {
      toast(`${fullName(query.data)} was deleted.`);
      queryClient.removeQueries({ queryKey: ['employee', id] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      navigate('/employees', { replace: true });
    },
    onError: (err) => {
      setConfirm(false);
      toast(getErrorMessage(err), 'error');
    }
  });

  if (!isValidId(id)) return <ErrorState message="Employee not found. The link is not valid." />;
  if (query.isPending) return <Spinner label="Loading employee…" />;
  if (query.isError) {
    return (
      <div>
        <ErrorState message={getErrorMessage(query.error)} onRetry={query.error.response ? undefined : () => query.refetch()} />
        <p className="center"><Link to="/employees">Back to employees</Link></p>
      </div>
    );
  }

  const emp = query.data;
  const rows = [
    ['First name', emp.first_name],
    ['Last name', emp.last_name],
    ['Email', emp.email],
    ['Position', emp.position],
    ['Department', emp.department],
    ['Salary', formatSalary(emp.salary)],
    ['Date of joining', formatDate(emp.date_of_joining)],
    ['Created', formatDate(emp.created_at)],
    ['Last updated', formatDate(emp.updated_at)]
  ];

  return (
    <section>
      <p><Link to="/employees">← Back to employees</Link></p>
      <div className="card details">
        <div className="details-head">
          <Avatar path={emp.profile_picture} name={fullName(emp)} size={120} />
          <div>
            <h1>{fullName(emp)}</h1>
            <p className="muted">{emp.position} · {emp.department}</p>
          </div>
        </div>
        <dl className="details-list">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="form-actions">
          <button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}>Delete</button>
          <Link to={`/employees/${emp._id}/edit`} className="btn btn-primary">Edit</Link>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Delete employee?"
        message={`This will permanently delete ${fullName(emp)} and their picture.`}
        busy={del.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() => del.mutate()}
      />
    </section>
  );
}
