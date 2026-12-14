const TITLE_MAX = 120;
const DESCRIPTION_MAX = 2000;

export type CaptionText = {
  title: string;
  description: string;
};

export type CaptionStatus = "ok" | "empty" | "unconfigured" | "error";

export type CaptionResult = CaptionText & {
  status: CaptionStatus;
  error?: string;
};

function stripWrappingQuotes(value: string) {
  const pairs = [
    ['"', '"'],
    ["“", "”"],
    ["'", "'"],
  ];
  for (const [open, close] of pairs) {
    if (value.startsWith(open) && value.endsWith(close) && value.length > open.length + close.length) {
      return value.slice(open.length, -close.length).trim();
    }
  }
  return value;
}

function clip(value: string, max: number) {
  const text = stripWrappingQuotes(value.trim());
  if (text.length <= max) return text;
  return text.slice(0, max).trim();
}

export function cleanCaption(input: {
  title?: string | null;
  description?: string | null;
}): CaptionText {
  return {
    title: clip(String(input.title ?? "").replace(/\s+/g, " "), TITLE_MAX),
    description: clip(String(input.description ?? ""), DESCRIPTION_MAX),
  };
}

export function fillCaption(
  current: CaptionText,
  suggestion: CaptionText,
  touched: { title: boolean; description: boolean },
): CaptionText {
  return {
    title: touched.title ? current.title : suggestion.title,
    description: touched.description ? current.description : suggestion.description,
  };
}
