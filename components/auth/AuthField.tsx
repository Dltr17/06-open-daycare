import type { InputHTMLAttributes, Ref } from "react";

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  inputClassName?: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function AuthField({
  id,
  label,
  className = "",
  inputClassName = "",
  inputRef,
  ...inputProps
}: AuthFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-2 block text-[12px] font-bold tracking-[0.7px] text-soft"
      >
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        className={`w-full rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[14px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:border-[#F2A78E] focus:outline-none ${inputClassName}`}
        {...inputProps}
      />
    </div>
  );
}
