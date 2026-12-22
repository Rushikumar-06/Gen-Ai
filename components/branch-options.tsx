import { byCollege } from "@/lib/rules";

export function BranchOptions({ branches }: { branches: { id: string; name: string; college: string }[] }) {
  const { alone, shared } = byCollege(branches);
  return (
    <>
      {alone.map(({ id, name, college }) => (
        <option key={id} value={id}>
          {`${name}, ${college}`}
        </option>
      ))}
      {shared.map(([college, items]) => (
        <optgroup key={college} label={college}>
          {items.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
