import { Button } from "./Button";
import { Icon } from "./Icon";

export function LookupForm({ label, value, placeholder, action, change, submit }: {
  label: string;
  value: string;
  placeholder?: string;
  action: string;
  change: (value: string) => void;
  submit: () => void;
}) {
  return (
    <form className="lookup" onSubmit={event => { event.preventDefault(); submit(); }}>
      <input aria-label={label} placeholder={placeholder} value={value} onChange={event => change(event.target.value)} />
      <Button type="submit" aria-label={action} title={action}><Icon name="plus" /></Button>
    </form>
  );
}
