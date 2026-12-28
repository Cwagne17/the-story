import { useId, type ReactNode } from "react";
import { Button } from "./Button";
import { Icon } from "./Icon";

// The parent coordinates dismissal when multiple dropdowns share one toolbar.
export function Dropdown({ label, tip, value, open, toggle, children, panelClass }: {
  label: string;
  tip?: string;
  value?: ReactNode;
  open: boolean;
  toggle: () => void;
  children: ReactNode;
  panelClass: string;
}) {
  const id = useId();
  return <>
    <Button aria-label={label} data-tip={tip} aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={toggle}>
      {value}<Icon name="down" />
    </Button>
    {open && <div className={panelClass} id={id}>{children}</div>}
  </>;
}
