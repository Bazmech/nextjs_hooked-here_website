import "server-only";

import { generateText, Output } from "ai";
import { z } from "zod";
import { cleanCaption, type CaptionText } from "@/lib/caption";

const DEFAULT_CAPTION_MODEL = "google/gemini-3.5-flash-lite";

const captionSchema = z.object({
  title: z.string().describe("Short caption, or an empty string when this is not a catch."),
  description: z
    .string()
    .describe("One or two sentences about what is visible, or an empty string."),
});

const instructions = `You caption photographs for an angling catch log.
The title is a short caption of at most 80 characters, with no surrounding quotes. Name the fish species only when it is clear from the photograph. Otherwise describe the subject plainly, for example "Fish on the unhooking mat".
The description is one or two sentences about what is visible: the fish, net, mat, bank, or water.
Do not invent weight, length, venue, peg, date, or weather.
When the photograph is not a catch, or the subject is unclear, use empty strings.`;

export function captionModel() {
  return process.env.CATCH_VISION_MODEL?.trim() || DEFAULT_CAPTION_MODEL;
}

export async function describeCatchImage(
  image: Uint8Array,
  signal?: AbortSignal,
): Promise<CaptionText> {
  const { output } = await generateText({
    model: captionModel(),
    instructions,
    maxOutputTokens: 400,
    maxRetries: 0,
    reasoning: "none",
    abortSignal: signal,
    timeout: { totalMs: 20_000 },
    output: Output.object({
      schema: captionSchema,
      name: "CatchCaption",
      description: "Title and description for one angling photograph",
    }),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "Caption this photograph for a catch log." },
          { type: "file", mediaType: "image/webp", data: image },
        ],
      },
    ],
  });

  if (!output) return { title: "", description: "" };
  return cleanCaption(output);
}
