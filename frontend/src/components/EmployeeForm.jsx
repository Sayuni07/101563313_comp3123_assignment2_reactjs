import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Field from './Field';
import { pictureUrl } from '../api/client';
import { MAX_FILE_MB, validateEmployee, validateImage } from '../utils/validation';
import { toDateInput } from '../utils/format';

const EMPTY = { first_name: '', last_name: '', email: '', position: '', department: '', salary: '', date_of_joining: '' };

// Shared form for Add + Update (controlled components, client validation, picture preview)
export default function EmployeeForm({ initial, submitLabel, busy, serverErrors = {}, onSubmit, cancelTo }) {
  const [values, setValues] = useState(() =>
    initial
      ? { ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, initial[k] ?? ''])), date_of_joining: toDateInput(initial.date_of_joining) }
      : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState('');
  const [removePicture, setRemovePicture] = useState(false);
  const fileInput = useRef(null);

  // Show backend field errors next to the right inputs
  useEffect(() => {
    if (Object.keys(serverErrors).length) {
      setErrors((e) => ({ ...e, ...serverErrors }));
      if (serverErrors.profile_picture) setFileError(serverErrors.profile_picture);
    }
  }, [serverErrors]);

  // Release the object URL used for the preview
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: '' }));
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const problem = validateImage(f);
    if (problem) {
      setFileError(problem);
      setFile(null);
      setPreview(null);
      e.target.value = '';
      return;
    }
    setFileError('');
    setFile(f);
    setRemovePicture(false);
    setPreview(URL.createObjectURL(f));
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    setFileError('');
    if (fileInput.current) fileInput.current.value = '';
  };

  const submit = (e) => {
    e.preventDefault();
    const found = validateEmployee(values);
    setErrors(found);
    if (Object.keys(found).length || fileError) return;
    onSubmit({ values: { ...values, salary: String(Number(values.salary)) }, file, removePicture });
  };

  const current = initial?.profile_picture && !removePicture ? pictureUrl(initial.profile_picture) : null;
  const shown = preview || current || '/placeholder-avatar.svg';

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <div className="picture-row">
        <img className="avatar avatar-lg" src={shown} alt={preview ? 'Selected picture preview' : 'Current profile picture'} />
        <div className="picture-controls">
          <label htmlFor="profile_picture" className="label">Profile picture</label>
          <input
            ref={fileInput}
            id="profile_picture"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFile}
            aria-describedby="picture-help"
            aria-invalid={!!fileError}
          />
          <small id="picture-help" className="hint">JPEG, PNG or WebP, up to {MAX_FILE_MB} MB.</small>
          {fileError && <small className="error-text" role="alert">{fileError}</small>}
          <div className="picture-actions">
            {file && <button type="button" className="btn btn-link" onClick={clearFile}>Remove selected file</button>}
            {!file && initial?.profile_picture && (
              <label className="checkbox">
                <input type="checkbox" checked={removePicture} onChange={(e) => setRemovePicture(e.target.checked)} />
                Remove current picture
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <Field id="first_name" label="First name" value={values.first_name} onChange={set('first_name')} error={errors.first_name} maxLength={50} required autoComplete="off" />
        <Field id="last_name" label="Last name" value={values.last_name} onChange={set('last_name')} error={errors.last_name} maxLength={50} required autoComplete="off" />
        <Field id="email" label="Email" type="email" value={values.email} onChange={set('email')} error={errors.email} maxLength={100} required autoComplete="off" />
        <Field id="position" label="Position" value={values.position} onChange={set('position')} error={errors.position} maxLength={100} required />
        <Field id="department" label="Department" value={values.department} onChange={set('department')} error={errors.department} maxLength={100} required />
        <Field id="salary" label="Salary (CAD)" type="number" min="0.01" step="0.01" inputMode="decimal" value={values.salary} onChange={set('salary')} error={errors.salary} required />
        <Field id="date_of_joining" label="Date of joining" type="date" value={values.date_of_joining} onChange={set('date_of_joining')} error={errors.date_of_joining} required />
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-outline">Cancel</Link>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
