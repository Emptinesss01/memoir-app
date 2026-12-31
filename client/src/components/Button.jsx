import { Link } from 'react-router-dom';

export function Button({ children, to, variant = 'primary', type = 'button', className = '', ...props }) {
  const classes = `button ${variant} ${className}`.trim();
  if (to) return <Link className={classes} to={to} {...props}>{children}</Link>;
  return <button className={classes} type={type} {...props}>{children}</button>;
}
