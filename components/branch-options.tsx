export function byCollege<T extends { college: string }>(branches: T[]) {
  return [...Map.groupBy(branches, ({ college }) => college)];
}

export function BranchOptions({ branches }: { branches: { id: string; name: string; college: string }[] }) {
  return byCollege(branches).map(([college, items]) => (
    <optgroup key={college} label={college}>
      {items.map((branch) => (
        <option key={branch.id} value={branch.id}>
          {branch.name}
        </option>
      ))}
    </optgroup>
  ));
}
