export function BranchOptions({ branches }: { branches: { id: string; name: string }[] }) {
  return branches.map(({ id, name }) => (
    <option key={id} value={id}>
      {name}
    </option>
  ));
}
