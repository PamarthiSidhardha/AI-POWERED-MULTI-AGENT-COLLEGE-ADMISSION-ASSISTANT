import { z } from 'zod';

const SafeUrlSchema = z.string().refine(
  (value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  },
  { message: 'URL must use http or https protocol' }
);

export const ChartSeriesSchema = z.object({
  key: z.string().min(1).max(64),
  label: z.string().min(1).max(80),
  color: z.string().max(32).optional(),
});

export const ChartBlockSchema = z.object({
  type: z.literal('chart'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  chartType: z.enum(['bar', 'line', 'area', 'pie']),
  xKey: z.string().min(1).max(64),
  series: z.array(ChartSeriesSchema).min(1).max(6),
  data: z.array(z.record(z.string(), z.union([z.string(), z.number()]))).min(1).max(60),
  unit: z.string().max(32).optional(),
  caption: z.string().max(260).optional(),
});

export const ComparisonTableBlockSchema = z.object({
  type: z.literal('comparison_table'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  columns: z.array(z.string().min(1).max(80)).min(2).max(8),
  rows: z
    .array(
      z.object({
        label: z.string().min(1).max(120),
        values: z.array(z.union([z.string(), z.number()])).min(1).max(8),
        highlight: z.boolean().optional(),
      })
    )
    .min(1)
    .max(30),
  footnote: z.string().max(280).optional(),
});

export const DiagramBlockSchema = z.object({
  type: z.literal('diagram'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  code: z.string().min(8).max(6000),
  caption: z.string().max(260).optional(),
});

export const TimelineBlockSchema = z.object({
  type: z.literal('timeline'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  interactiveChecklist: z.boolean().optional(),
  items: z
    .array(
      z.object({
        period: z.string().min(1).max(60),
        title: z.string().min(1).max(140),
        description: z.string().min(1).max(500),
        status: z.enum(['completed', 'active', 'upcoming']).optional(),
        tags: z.array(z.string().max(40)).max(6).optional(),
      })
    )
    .min(1)
    .max(30),
});

export const StepsBlockSchema = z.object({
  type: z.literal('steps'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  steps: z
    .array(
      z.object({
        stepNumber: z.number().int().positive().optional(),
        title: z.string().min(1).max(140),
        detail: z.string().min(1).max(800),
        formula: z.string().max(300).optional(),
        code: z.string().max(800).optional(),
      })
    )
    .min(1)
    .max(16),
});

export const CalculatorBlockSchema = z.object({
  type: z.literal('calculator'),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  mode: z.enum(['quadratic', 'emi', 'compound_interest', 'percentage', 'statistics']),
  defaults: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});

export const NoticeBlockSchema = z.object({
  type: z.literal('notice'),
  variant: z.enum(['info', 'warning', 'success', 'limitation']),
  title: z.string().min(1).max(140),
  body: z.string().min(1).max(800),
});

export const ExpandableBlockSchema = z.object({
  type: z.literal('expandable'),
  title: z.string().min(1).max(160),
  summary: z.string().max(260).optional(),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(140),
        content: z.string().min(1).max(2000),
        defaultOpen: z.boolean().optional(),
      })
    )
    .min(1)
    .max(12),
});

export const PortalCardsBlockSchema = z.object({
  type: z.literal('portal_cards'),
  title: z.string().min(1).max(160),
  items: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        category: z.string().max(60).optional(),
        url: SafeUrlSchema,
        description: z.string().min(1).max(320),
        badge: z.string().max(48).optional(),
      })
    )
    .min(1)
    .max(12),
});

export const FilePreviewBlockSchema = z.object({
  type: z.literal('file_preview'),
  filename: z.string().min(1).max(180),
  fileType: z.string().max(60).optional(),
  sizeLabel: z.string().max(40).optional(),
  summary: z.string().min(1).max(1000),
  highlights: z.array(z.string().max(260)).max(10).optional(),
});

export const GenUiBlockSchema = z.discriminatedUnion('type', [
  ChartBlockSchema,
  ComparisonTableBlockSchema,
  DiagramBlockSchema,
  TimelineBlockSchema,
  StepsBlockSchema,
  CalculatorBlockSchema,
  NoticeBlockSchema,
  ExpandableBlockSchema,
  PortalCardsBlockSchema,
  FilePreviewBlockSchema,
]);

export type GenUiBlock = z.infer<typeof GenUiBlockSchema>;

export type ParsedResponseSegment =
  | { kind: 'markdown'; content: string }
  | { kind: 'genui'; block: GenUiBlock }
  | { kind: 'streaming_block'; label: string };

const CLOSED_GENUI_FENCE_REGEX = /```genui\s*\n([\s\S]*?)```/gi;
const OPEN_GENUI_FENCE_REGEX = /```genui[\s\S]*$/i;

export function parseGenUiJson(raw: string): GenUiBlock | null {
  try {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = JSON.parse(trimmed);
    const result = GenUiBlockSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function extractValidatedGenUiBlocks(markdown: string): {
  blocks: GenUiBlock[];
  invalidCount: number;
} {
  const blocks: GenUiBlock[] = [];
  let invalidCount = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(CLOSED_GENUI_FENCE_REGEX.source, 'gi');
  while ((match = regex.exec(markdown)) !== null) {
    const block = parseGenUiJson(match[1]);
    if (block) {
      blocks.push(block);
    } else {
      invalidCount += 1;
    }
  }
  return { blocks, invalidCount };
}

export function parseResponseSegments(
  markdown: string,
  options?: { isStreaming?: boolean }
): ParsedResponseSegment[] {
  const isStreaming = Boolean(options?.isStreaming);
  const segments: ParsedResponseSegment[] = [];
  if (!markdown) return segments;

  let working = markdown;
  let hasUnclosedGenUi = false;

  // Detect unclosed ```genui block at the tail while streaming
  const allClosedEnd = (() => {
    const regex = new RegExp(CLOSED_GENUI_FENCE_REGEX.source, 'gi');
    let lastEnd = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(working)) !== null) {
      lastEnd = m.index + m[0].length;
    }
    return lastEnd;
  })();

  const tail = working.slice(allClosedEnd);
  const unclosedMatch = tail.match(OPEN_GENUI_FENCE_REGEX);
  if (unclosedMatch && unclosedMatch.index !== undefined) {
    working = working.slice(0, allClosedEnd + unclosedMatch.index);
    hasUnclosedGenUi = true;
  }

  const regex = new RegExp(CLOSED_GENUI_FENCE_REGEX.source, 'gi');
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(working)) !== null) {
    const before = working.slice(cursor, match.index);
    if (before.trim()) {
      segments.push({ kind: 'markdown', content: before });
    }
    const validated = parseGenUiJson(match[1]);
    if (validated) {
      segments.push({ kind: 'genui', block: validated });
    }
    cursor = match.index + match[0].length;
  }

  const remainder = working.slice(cursor);
  if (remainder.trim()) {
    segments.push({ kind: 'markdown', content: remainder });
  }

  if (hasUnclosedGenUi && isStreaming) {
    segments.push({
      kind: 'streaming_block',
      label: 'Building interactive visual...',
    });
  }

  return segments;
}

export function stripInvalidGenUiBlocks(markdown: string): string {
  return markdown.replace(CLOSED_GENUI_FENCE_REGEX, (fullMatch, jsonBody) => {
    const valid = parseGenUiJson(String(jsonBody || ''));
    return valid ? fullMatch : '';
  });
}
