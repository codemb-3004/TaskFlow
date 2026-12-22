// A small coloured label for a status or priority.
export default function Badge({ value }) {
  const className = value.toLowerCase().replace(' ', '-');
  return <span className={`badge badge-${className}`}>{value}</span>;
}
