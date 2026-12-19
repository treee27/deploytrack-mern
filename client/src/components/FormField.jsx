export default function FormField({ label, id, as = 'input', children, ...props }) {
  const Control = as;
  return (
    <label className="form-field" htmlFor={id}>
      <span>{label}</span>
      {as === 'textarea' ? <textarea id={id} {...props} /> : (
        as === 'select'
          ? <select id={id} {...props}>{children}</select>
          : <Control id={id} {...props} />
      )}
    </label>
  );
}
