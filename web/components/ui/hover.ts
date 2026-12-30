// The one hover all buttons share: a colour sweeps in from the left (.btn-fill in globals.css).
// solid: buttons with a fill or a border. quiet: small ones without either, on light or dark ground.
export const hover = {
  solid: "btn-fill [--fill:var(--color-stamp-ink)] hover:border-stamp-ink hover:text-surface",
  quiet: "btn-fill [--fill:var(--color-sage)] hover:text-forest",
  quietOnDark: "btn-fill [--fill:var(--color-forest-800)] hover:text-surface",
};
