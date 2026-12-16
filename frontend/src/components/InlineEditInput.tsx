import React, { useRef, useState } from 'react';

type InlineEditInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'onKeyDown'
> & {
  initialValue: string;
  /** Called with the trimmed value when it is non-empty and changed. */
  onCommit: (value: string) => void;
  /** Called once editing ends, whether or not anything was committed. */
  onClose: () => void;
};

/**
 * Rename field: Enter or clicking away saves, Escape cancels. Saves at most
 * once, even when Enter unmounts the input and a blur follows.
 */
export const InlineEditInput: React.FC<InlineEditInputProps> = ({
  initialValue,
  onCommit,
  onClose,
  ...inputProps
}) => {
  const [value, setValue] = useState(initialValue);
  const finishedRef = useRef(false);

  const finish = (save: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const trimmed = value.trim();
    if (save && trimmed && trimmed !== initialValue.trim()) {
      onCommit(trimmed);
    }
    onClose();
  };

  return (
    <input
      type="text"
      {...inputProps}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finish(true);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          finish(false);
        }
      }}
    />
  );
};
