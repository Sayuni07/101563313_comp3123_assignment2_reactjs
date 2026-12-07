import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteEmployee, getEmployees, searchEmployees } from '../api/employees';
import { getErrorMessage } from '../api/errors';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, Spinner } from '../components/Status';
import { formatDate, formatSalary, fullName } from '../utils/format';

export default function EmployeeList() {
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Search terms live in the URL (?department=&position=) so a refresh keeps them
  const [params, setParams] = useSearchParams();
  const [department, setDepartment] = useState(params.get('department') || '');
  const [position, setPosition] = useState(params.get('position') || '');
  const [toDelete, setToDelete] = useState(null);

  // Debounce: only call the API 400ms after the user stops typing
  const dDept = useDebounce(department.trim());
  const dPos = useDebounce(position.trim());
  const searching = !!(dDept || dPos);

  const query = useQuery({
    queryKey: searching ? ['employees', 'search', dDept, dPos] : ['employees', 'all'],
    // Search is done by the backend (GET /employees/search), never by filtering in the browser
    queryFn: () => (searching ? searchEmployees({ department: dDept, position: dPos }) : getEmployees()),
    placeholderData: keepPreviousData
  });

  // Keep the URL in sync with the (debounced) search terms
  useEffect(() => {
    const next = {};
    if (dDept) next.department = dDept;
    if (dPos) next.position = dPos;
    setParams(next, { replace: true });
  }, [dDept, dPos, setParams]);

  const del = useMutation({
    mutationFn: (emp) => deleteEmployee(emp._id),
    onSuccess: (_d, emp) => {
      toast(`${fullName(emp)} was deleted.`);
      setToDelete(null);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (err) => {
      toast(getErrorMessage(err), 'error');
      setToDelete(null);
    }
  });

  const clearSearch = () => {
    setDepartment('');
    setPosition('');
    setParams({}, { replace: true });
  };

  const employees = query.data || [];
  const typing = department.trim() !== dDept || position.trim() !== dPos;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Employees</h1>
          <p className="muted">Only employees you created are shown.</p>
        </div>
        <Link to="/employees/add" className="btn btn-primary">+ Add employee</Link>
      </div>

      <form className="card search" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="search-department">Department</label>
          <input id="search-department" type="search" placeholder="e.g. Engineering" value={department} maxLength={100} onChange={(e) => setDepartment(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="search-position">Position</label>
          <input id="search-position" type="search" placeholder="e.g. Developer" value={position} maxLength={100} onChange={(e) => setPosition(e.target.value)} />
        </div>
        <button type="button" className="btn btn-outline" onClick={clearSearch} disabled={!department && !position}>
          Clear search
        </button>
      </form>

      {searching && !query.isError && (
        <p className="muted result-info" aria-live="polite">
          {typing || query.isFetching ? 'Searching…' : `${employees.length} result${employees.length === 1 ? '' : 's'} for your search`}
        </p>
      )}

      {query.isPending ? (
        <Spinner label="Loading employees…" />
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : employees.length === 0 ? (
        searching ? (
          <EmptyState title="No employees match your search.">
            <button type="button" className="btn btn-outline" onClick={clearSearch}>Show all employees</button>
          </EmptyState>
        ) : (
          <EmptyState title="No employees yet.">
            <p className="muted">Add your first employee to get started.</p>
            <Link to="/employees/add" className="btn btn-primary">Add employee</Link>
          </EmptyState>
        )
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Photo</th>
                <th scope="col">Name</th>
                <th scope="col">Position</th>
                <th scope="col">Department</th>
                <th scope="col" className="hide-sm">Salary</th>
                <th scope="col" className="hide-sm">Joined</th>
                <th scope="col" className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td data-label="Photo"><Avatar path={emp.profile_picture} name={fullName(emp)} /></td>
                  <td data-label="Name">
                    <Link to={`/employees/${emp._id}`} className="name-link">{fullName(emp)}</Link>
                    <div className="muted small">{emp.email}</div>
                  </td>
                  <td data-label="Position">{emp.position}</td>
                  <td data-label="Department">{emp.department}</td>
                  <td data-label="Salary" className="hide-sm">{formatSalary(emp.salary)}</td>
                  <td data-label="Joined" className="hide-sm">{formatDate(emp.date_of_joining)}</td>
                  <td className="right actions">
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => navigate(`/employees/${emp._id}`)}>View</button>
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => navigate(`/employees/${emp._id}/edit`)}>Edit</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => setToDelete(emp)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete employee?"
        message={toDelete ? `This will permanently delete ${fullName(toDelete)} and their picture.` : ''}
        busy={del.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => del.mutate(toDelete)}
      />
    </section>
  );
}
