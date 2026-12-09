import { describe, expect, it } from "vitest";
import { decodeEntities } from "../src/entities.js";
import { htmlForAi } from "../src/index.js";

const ent = (name: string): string => `&${name};`;

describe("entities, tokenizer, filter & renderer edge cases", () => {
	it("decodes named, decimal, hex, unknown, and invalid HTML entities", () => {
		const raw = [
			ent("amp"),
			ent("lt"),
			ent("gt"),
			ent("quot"),
			ent("apos"),
			ent("nbsp"),
			ent("mdash"),
			ent("#8377"),
			ent("#x20B9"),
			ent("#X2192"),
			ent("#0"),
			ent("#99999999"),
			ent("#xD800"),
			ent("notarealentity"),
		].join(" ");

		const decoded = decodeEntities(raw);
		expect(decoded).toBe(
			`& < > " '   — ₹ ₹ → \ufffd \ufffd \ufffd ${ent("notarealentity")}`,
		);
	});

	it("handles comments, doctypes, unquoted attributes, and truncated tags", () => {
		const html = [
			"<!DOCTYPE html>",
			"<!-- stripped comment -->",
			"<?xml version='1.0'?>",
			"<div data-flag><a href=https://example.com/a>Unquoted</a></div>",
			"<div><span>Mismatched close</div>",
			"<p>Unclosed end </p",
		].join("");

		const md = htmlForAi(html);
		expect(md).toContain("[Unquoted](https://example.com/a)");
		expect(md).toContain("Mismatched close");
		expect(md).toContain("Unclosed end");
	});

	it("handles role=main, invalid baseUrl, empty inline tags, and headerless tables", () => {
		const html = [
			'<div role="main">',
			'  <p><strong>   </strong><em>Valid</em> <a href="/rel">Link</a></p>',
			"  <blockquote></blockquote>",
			"  <ul><li><p>List paragraph</p></li></ul>",
			"  <table><tr><td>A | B</td><td>C</td></tr><tr><td>D</td></tr></table>",
			"</div>",
		].join("");

		const md = htmlForAi(html, {
			mainContentOnly: true,
			baseUrl: "not-a-valid-url",
		});

		expect(md).toContain("*Valid* [Link](/rel)");
		expect(md).toContain("- List paragraph");
		expect(md).toContain("| A \\| B | C |");
		expect(md).toContain("| D |  |");
	});
});
