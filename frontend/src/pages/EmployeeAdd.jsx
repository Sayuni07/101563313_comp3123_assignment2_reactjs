import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import EmployeeForm from '../components/EmployeeForm';
import { createEmployee } from '../api/employees';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useToast } from '../context/ToastContext';
import { fullName } from '../utils/format';

export default function EmployeeAdd() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createEmployee,
    onSuccess: (emp) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast(`${fullName(emp)} was added.`);
      navigate(`/employees/${emp._id}`, { replace: true });
    }
  });

  // memoised so the form only reacts when a new error arrives
  const serverErrors = useMemo(() => (mutation.error ? getFieldErrors(mutation.error) : {}), [mutation.error]);

  return (
    <section>
      <h1>Add employee</h1>
      {mutation.error && <div className="alert alert-error" role="alert">{getErrorMessage(mutation.error)}</div>}
      <EmployeeForm
        submitLabel="Add employee"
        busy={mutation.isPending}
        serverErrors={serverErrors}
        onSubmit={(data) => mutation.mutate(data)}
        cancelTo="/employees"
      />
    </section>
  );
}
