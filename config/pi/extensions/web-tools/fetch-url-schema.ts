import { Type } from "typebox";
import { MAX_FIND_TEXT_LENGTH, MAX_FIND_TEXT_QUERIES } from "./fetch-url.js";

export const fetchUrlRangeSchema = Type.Object(
  {
    start: Type.Integer({
      minimum: 0,
      description: "First character offset to return.",
    }),
    end: Type.Integer({
      minimum: 0,
      description: "Exclusive character offset to return.",
    }),
  },
  { additionalProperties: false },
);

export const fetchUrlParameters = Type.Union([
  Type.Object(
    {
      url: Type.String({ description: "Public URL to fetch." }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      url: Type.String({ description: "Public URL to fetch." }),
      findText: Type.Union(
        [
          Type.String({ maxLength: MAX_FIND_TEXT_LENGTH }),
          Type.Array(Type.String({ maxLength: MAX_FIND_TEXT_LENGTH }), {
            maxItems: MAX_FIND_TEXT_QUERIES,
          }),
        ],
        { description: "Text to locate in the fetched page." },
      ),
      findMode: Type.Optional(
        Type.Union(
          [
            Type.Literal("exact"),
            Type.Literal("case-insensitive"),
            Type.Literal("fuzzy"),
          ],
          { description: "How to match the requested text." },
        ),
      ),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      url: Type.String({ description: "Public URL to fetch." }),
      range: fetchUrlRangeSchema,
    },
    { additionalProperties: false },
  ),
]);
