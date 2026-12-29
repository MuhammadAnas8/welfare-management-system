import { Transform } from 'class-transformer';

/** Removes spaces around a text before it is validated */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
