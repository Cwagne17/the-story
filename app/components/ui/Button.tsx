import type { ComponentProps } from "react";

const variants = {
  primary: "primary",
  toolbar: "atlas-topbar__button",
  back: "reading-back",
  close: "place-drawer__close",
  result: "result",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

// An action inside a form only submits when the caller explicitly requests it.
export function Button({ type = "button", variant, className, ...props }: Props) {
  const classes = [variant && variants[variant], className].filter(Boolean).join(" ");
  return <button type={type} className={classes || undefined} {...props} />;
}

export function CloseButton({ label, ...props }: Omit<Props, "children" | "aria-label"> & { label: string }) {
  return <Button variant="close" {...props} aria-label={label}>×</Button>;
}
