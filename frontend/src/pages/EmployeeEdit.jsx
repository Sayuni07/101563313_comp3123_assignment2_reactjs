import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployeeForm from '../components/EmployeeForm';
import { getEmployee, updateEmployee } from '../api/employees';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useToast } from '../context/ToastContext';
import { ErrorState, Spinner } from '../components/Status';
import { fullName } from '../utils/format';
import { isValidId } from '../utils/validation';

export default function EmployeeEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['employee', id],
    queryFn: () => getEmployee(id),
    enabled: isValidId(id),
    retry: (count, err) => !err.response && count < 2
  });

  const mutation = useMutation({
    mutationFn: updateEmployee,
    onSuccess: (emp) => {
      queryClient.setQueryData(['employee', id], emp);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast(`${fullName(emp)} was updated.`);
      navigate(`/employees/${id}`, { replace: true });
    }
  });

  // memoised so the form only reacts when a new error arrives
  const serverErrors = useMemo(() => (mutation.error ? getFieldErrors(mutation.error) : {}), [mutation.error]);

  if (!isValidId(id)) return <ErrorState message="Employee not found. The link is not valid." />;
  if (query.isPending) return <Spinner label="Loading employee…" />;
  if (query.isError) {
    return (
      <div>
        <ErrorState message={getErrorMessage(query.error)} />
        <p className="center"><Link to="/employees">Back to employees</Link></p>
      </div>
    );
  }

  return (
    <section>
      <p><Link to={`/employees/${id}`}>← Back to details</Link></p>
      <h1>Edit {fullName(query.data)}</h1>
      {mutation.error && <div className="alert alert-error" role="alert">{getErrorMessage(mutation.error)}</div>}
      <EmployeeForm
        key={query.data.updated_at}
        initial={query.data}
        submitLabel="Save changes"
        busy={mutation.isPending}
        serverErrors={serverErrors}
        onSubmit={(data) => mutation.mutate({ id, ...data })}
        cancelTo={`/employees/${id}`}
      />
    </section>
  );
}
