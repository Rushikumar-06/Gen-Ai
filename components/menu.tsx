export function Menu({
  id,
  className,
  button,
  children,
}: {
  id: string;
  className: string;
  button: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="shrink-0" style={{ "--anchor": `--${id}` } as React.CSSProperties}>
      <button type="button" popoverTarget={id} className={`menu-anchor ${className}`}>
        {button}
      </button>
      <div id={id} popover="auto" className="menu">
        {children}
      </div>
    </div>
  );
}
