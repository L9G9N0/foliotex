import type { ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const variants = cva('', {
  variants: { variant: { outline: '', default: 'primary', ghost: 'ghost', destructive: 'danger' } },
  defaultVariants: { variant: 'outline' },
});
export function Button({ className, variant, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof variants>) {
  return <button type={type} className={twMerge(clsx(variants({ variant }), className))} {...props} />;
}
