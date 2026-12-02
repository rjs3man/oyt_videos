import tokens from "./tokens.json";

export const C = tokens.colors;
export const SAFE = tokens.safe;
export const STROKE = tokens.stroke;

export const HEAD_FONT = "'Mona Sans', sans-serif";
export const BODY_FONT = "sans-serif";

/** Mona Sans, wide and heavy: the headline signature. */
export const headline = {
  fontFamily: HEAD_FONT,
  fontWeight: 900,
  fontStretch: "118%",
  letterSpacing: "-0.01em",
} as const;
