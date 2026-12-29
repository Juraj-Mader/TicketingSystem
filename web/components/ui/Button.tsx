import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "light";
type Size = "md" | "sm";

interface CommonProps {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  className?: string;
}

type LinkButtonProps = CommonProps & { href: string; external?: boolean } & Omit<ComponentProps<"a">, "href" | "children" | "className">;
type NativeButtonProps = CommonProps & { href?: undefined } & Omit<ComponentProps<"button">, "children" | "className">;

const base =
  "group/btn relative isolate inline-flex select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-[10px] font-medium transition-[color,background-color,border-color,transform] duration-300 ease-[var(--ease-print)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, { box: string; sweep: string }> = {
  primary: { box: "bg-forest text-surface", sweep: "bg-forest-900" },
  secondary: { box: "border-[1.5px] border-forest text-forest hover:text-surface", sweep: "bg-forest" },
  light: { box: "bg-surface text-forest", sweep: "bg-sage" },
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-[0.95rem]",
  sm: "h-10 px-4 text-sm",
};

// Hover: a fill sweeps in from the left, the label slides up and is replaced by its copy, the arrow shifts.
function Inner({ children, variant, arrow }: { children: ReactNode; variant: Variant; arrow: boolean }) {
  return (
    <>
      <span
        aria-hidden
        className={`absolute inset-0 -z-10 -translate-x-[101%] transition-transform duration-500 ease-[var(--ease-print)] group-hover/btn:translate-x-0 motion-reduce:hidden ${variants[variant].sweep}`}
      />
      <span className="relative block overflow-hidden leading-[1.35]">
        <span className="block transition-transform duration-300 ease-[var(--ease-print)] group-hover/btn:-translate-y-full motion-reduce:group-hover/btn:translate-y-0">
          {children}
        </span>
        <span
          aria-hidden
          className="absolute inset-x-0 top-full block transition-transform duration-300 ease-[var(--ease-print)] group-hover/btn:-translate-y-full motion-reduce:hidden"
        >
          {children}
        </span>
      </span>
      {arrow && (
        <ArrowRight
          aria-hidden
          className="size-4 shrink-0 transition-transform duration-300 ease-[var(--ease-print)] group-hover/btn:translate-x-1"
        />
      )}
    </>
  );
}

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { children, variant = "primary", size = "md", arrow = false, className = "" } = props;
  const classes = `${base} ${variants[variant].box} ${sizes[size]} ${className}`;

  if (props.href !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { href, external, children: _c, variant: _v, size: _s, arrow: _a, className: _cl, ...rest } = props;
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
          <Inner variant={variant} arrow={arrow}>
            {children}
          </Inner>
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...rest}>
        <Inner variant={variant} arrow={arrow}>
          {children}
        </Inner>
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { children: _c, variant: _v, size: _s, arrow: _a, className: _cl, href: _h, type = "button", ...rest } = props;
  return (
    <button type={type} className={classes} {...rest}>
      <Inner variant={variant} arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}

// A row of buttons that stacks on very narrow screens (≤370px)
export function ButtonRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-3 min-[371px]:flex-row min-[371px]:flex-wrap ${className}`}>{children}</div>;
}
