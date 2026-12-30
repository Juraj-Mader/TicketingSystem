import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { hover } from "./hover";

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

const base = `inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium disabled:pointer-events-none disabled:opacity-50 ${hover.solid}`;

const variants: Record<Variant, string> = {
  primary: "bg-forest text-surface",
  secondary: "border-[1.5px] border-forest text-forest",
  light: "bg-surface text-forest",
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-[0.95rem]",
  sm: "h-10 px-4 text-sm",
};

function Inner({ children, arrow }: { children: ReactNode; arrow: boolean }) {
  return (
    <>
      {children}
      {arrow && <ArrowRight aria-hidden className="size-4 shrink-0" />}
    </>
  );
}

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { children, variant = "primary", size = "md", arrow = false, className = "" } = props;
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`;

  if (props.href !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { href, external, children: _c, variant: _v, size: _s, arrow: _a, className: _cl, ...rest } = props;
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
          <Inner arrow={arrow}>
            {children}
          </Inner>
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...rest}>
        <Inner arrow={arrow}>
          {children}
        </Inner>
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { children: _c, variant: _v, size: _s, arrow: _a, className: _cl, href: _h, type = "button", ...rest } = props;
  return (
    <button type={type} className={classes} {...rest}>
      <Inner arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}

// A row of buttons that stacks on very narrow screens (≤370px)
export function ButtonRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-3 min-[371px]:flex-row min-[371px]:flex-wrap ${className}`}>{children}</div>;
}
