import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGlossLine } from "../src/lib/glossParser";
import { linesToParagraphs } from "../src/lib/pdfParser";
import { findCluster, splitSentences, tokenize } from "../src/lib/tokenizer";

test("repairs hyphenated line breaks and drops page numbers", () => {
  const line = (text: string, y: number) => ({ text, y, x: 50, height: 10 });
  assert.deepEqual(linesToParagraphs([line("It was in-", 700), line("credible to me.", 686), line("12", 40)]), [
    "It was incredible to me.",
  ]);
});

test("does not split after honorifics", () => {
  assert.equal(splitSentences("Mr. Darcy left. He was proud.").length, 2);
});

test("finds a multi-word cluster containing the hovered word", () => {
  const { tokens } = tokenize(["He was taken aback, by no means pleased."]);
  const aback = tokens.find((t) => t.cleanWord === "aback")!;
  const ids = findCluster(tokens, 0, "taken aback", aback.index);
  assert.deepEqual(ids.map((i) => tokens[i].cleanWord), ["taken", "aback"]);
});

test("parses model lines and ignores noise", () => {
  assert.equal(parseGlossLine("```json"), null);
  assert.equal(parseGlossLine('{"s":0,"w":"x"'), null);
  assert.equal(parseGlossLine('{"s":0,"w":"owing to","th":"เนื่องจาก","i":1},')?.result.isIdiomOrPhrase, true);
});
