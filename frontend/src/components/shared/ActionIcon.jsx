const paths = {
  view: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  assign: <><path d="M15 8h5v5" /><path d="m20 8-7 7-3-3-6 6" /></>,
  unassign: <><path d="M4 7h5V2" /><path d="m4 7 6 6 3-3 7 7" /></>,
  edit: <><path d="m4 16-.8 4.8L8 20l10.8-10.8a2.1 2.1 0 0 0-3-3L4 16Z" /><path d="m14.5 7.5 2 2" /></>,
  delete: <><path d="M4 7h16M10 11v5M14 11v5M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
};

const ActionIcon = ({ name }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0">
    {paths[name]}
  </svg>
);

export default ActionIcon;
