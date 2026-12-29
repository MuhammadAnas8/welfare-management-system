import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

interface SearchInputProps {
  /** Also read out by screen readers, such as "Search by name or email" */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** Pass the value through useDebouncedValue before sending it to the server. */
export function SearchInput({ label, value, onChange }: SearchInputProps) {
  return (
    <div className="relative w-full self-start">
      <Search
        className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pl-10"
      />
    </div>
  );
}
