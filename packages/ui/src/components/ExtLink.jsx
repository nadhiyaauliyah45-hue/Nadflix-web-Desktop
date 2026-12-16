import { openExternal } from "@nadflix/shared";

// Link ke situs luar. Di desktop dibuka di browser default (bukan di jendela aplikasi).
export default function ExtLink({ href, children, ...props }) {
  const handleClick = (e) => {
    e.preventDefault();
    openExternal(href);
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      {...props}
    >
      {children}
    </a>
  );
}
