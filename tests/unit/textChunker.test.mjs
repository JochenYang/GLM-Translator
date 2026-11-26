/**
 * textChunker: 切点避开缩写/小数/域名/代码围栏，且用分隔符可无损还原原文。
 * Run: node --test tests/unit/textChunker.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  chunkText,
  chunkTextWithSeparators,
} from "../../src/utils/textChunker.js";

/** 每个块（含其 sep）的结束位置，即下一块的起始位置。 */
function boundaries(parts) {
  const out = [];
  let pos = 0;
  for (const part of parts) {
    pos += part.text.length;
    out.push(pos);
    pos += part.sep.length;
  }
  return out;
}

function joinParts(parts) {
  return parts.map((p) => p.text + p.sep).join("");
}

/** 给定原文偏移，返回它落在哪个块的 [start, end) 内。 */
function chunkIndexOf(parts, offset) {
  let pos = 0;
  for (let i = 0; i < parts.length; i++) {
    const end = pos + parts[i].text.length + parts[i].sep.length;
    if (offset < end) return i;
    pos = end;
  }
  return parts.length - 1;
}

describe("textChunker tokens are never split", () => {
  it("does not cut at the abbreviation Dr.", () => {
    const text = `${"x".repeat(1990)} Dr. Smith arrived. ${"y".repeat(300)}`;
    const parts = chunkTextWithSeparators(text, 2000);
    assert.equal(joinParts(parts), text);

    const drIndex = text.indexOf("Dr.");
    const spaceAfterDr = drIndex + 3;
    assert.ok(
      !boundaries(parts).slice(0, -1).includes(spaceAfterDr),
      "boundary must not fall right after Dr."
    );
    // 第一块在该缩写前的空格处结束，而不是吞到 "Dr." 后面。
    assert.equal(parts[0].text.length, 1990);
  });

  it("does not cut inside a decimal number", () => {
    const text = `${"x".repeat(1985)} pi is 3.14 exactly. ${"y".repeat(300)}`;
    const parts = chunkTextWithSeparators(text, 2000);
    assert.equal(joinParts(parts), text);

    const tokenStart = text.indexOf("3.14");
    const tokenEnd = tokenStart + "3.14".length;
    assert.equal(
      chunkIndexOf(parts, tokenStart),
      chunkIndexOf(parts, tokenEnd - 1),
      "3.14 must stay inside one chunk"
    );
  });

  it("does not cut inside a domain name", () => {
    const text = `${"x".repeat(1980)} visit example.com now. ${"y".repeat(300)}`;
    const parts = chunkTextWithSeparators(text, 2000);
    assert.equal(joinParts(parts), text);

    const tokenStart = text.indexOf("example.com");
    const tokenEnd = tokenStart + "example.com".length;
    assert.equal(chunkIndexOf(parts, tokenStart), chunkIndexOf(parts, tokenEnd - 1));
  });

  it("does not cut inside a code fence", () => {
    const fence = "```\nconst a = 1;\nconsole.log(a);\n```";
    const text = `${"x".repeat(1500)}\n${fence}\n${"y".repeat(600)}`;
    const parts = chunkTextWithSeparators(text, 2000);
    assert.equal(joinParts(parts), text);

    const fenceStart = text.indexOf("```");
    const fenceEnd = text.lastIndexOf("```") + 3;
    for (const b of boundaries(parts).slice(0, -1)) {
      assert.ok(
        b <= fenceStart || b >= fenceEnd,
        `cut at ${b} is inside the code fence [${fenceStart}, ${fenceEnd}]`
      );
    }
  });

  it("falls back to hard split when the fence itself is overlong", () => {
    const text = `\`\`\`\n${"z".repeat(4500)}\n\`\`\``;
    const parts = chunkTextWithSeparators(text, 2000);
    assert.ok(parts.length >= 3);
    assert.equal(joinParts(parts), text);
    for (const part of parts) {
      assert.ok(part.text.length + part.sep.length <= 2000);
    }
  });
});

describe("textChunker separators", () => {
  it("restores paragraph breaks, single newlines and spaces exactly", () => {
    const text = [
      `${"a".repeat(30)} ${"b".repeat(30)}`,
      `${"c".repeat(30)}\n${"d".repeat(30)}`,
      `${"e".repeat(30)}`,
    ].join("\n\n");
    for (const size of [20, 35, 64]) {
      const parts = chunkTextWithSeparators(text, size);
      assert.equal(joinParts(parts), text, `size=${size}`);
      for (const part of parts) {
        assert.ok(part.text.length + part.sep.length <= size);
      }
    }
  });

  it("chunkText keeps a string[] result that concatenates to the source", () => {
    const text = `${"a".repeat(120)} ${"b".repeat(120)}\n\n${"c".repeat(120)}`;
    const chunks = chunkText(text, 100);
    assert.ok(Array.isArray(chunks));
    assert.equal(chunks.join(""), text);
    for (const chunk of chunks) {
      assert.ok(chunk.length <= 100);
      assert.equal(typeof chunk, "string");
    }
  });

  it("returns a single chunk for short text and [] for blank text", () => {
    assert.deepEqual(chunkTextWithSeparators("hello", 2000), [
      { text: "hello", sep: "" },
    ]);
    assert.deepEqual(chunkTextWithSeparators("   ", 2000), []);
    assert.deepEqual(chunkText(null, 2000), []);
    assert.deepEqual(chunkText("hello", 2000), ["hello"]);
  });

  it("cuts CJK text after sentence punctuation even without spaces", () => {
    const sentence = "这是一句没有空格的中文句子。";
    const text = sentence.repeat(60);
    const parts = chunkTextWithSeparators(text, 500);
    assert.ok(parts.length >= 2);
    assert.equal(
      parts.map((p) => p.text + p.sep).join(""),
      text
    );
    for (const part of parts.slice(0, -1)) {
      assert.ok(
        part.text.endsWith("。"),
        `chunk must end at 。 but ended with "${part.text.slice(-6)}"`
      );
      assert.ok(part.text.length <= 500);
    }
  });
});
