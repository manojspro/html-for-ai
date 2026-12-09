import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { htmlForAi, htmlForAiWithStats } from "./index.js";

async function readStdin(): Promise<string> {
	if (stdin.isTTY) {
		return "";
	}
	const chunks: string[] = [];
	stdin.setEncoding("utf8");
	for await (const chunk of stdin) {
		chunks.push(String(chunk));
	}
	return chunks.join("");
}

async function main(): Promise<void> {
	const args = process.argv.slice(2);
	const showStats = args.includes("--stats");
	const mainContentOnly = args.includes("--main-only");
	const stripLinks = args.includes("--strip-links");
	const stripImages = args.includes("--strip-images");
	const fileArg = args.find((a) => !a.startsWith("-"));

	const html = fileArg ? await readFile(fileArg, "utf8") : await readStdin();
	if (!html.trim()) {
		console.error(
			"Usage: cat page.html | html-for-ai [--stats] [--main-only] [--strip-links] [--strip-images]",
		);
		process.exitCode = 1;
		return;
	}

	const opts = { mainContentOnly, stripLinks, stripImages };

	if (showStats) {
		const { markdown, stats } = htmlForAiWithStats(html, opts);
		process.stdout.write(`${markdown}\n\n`);
		console.error(
			`[html-for-ai] chars: ${stats.htmlChars} -> ${stats.mdChars} | est. tokens: ${stats.estimatedTokensBefore} -> ${stats.estimatedTokensAfter} (-${stats.savedPercent}%)`,
		);
	} else {
		process.stdout.write(`${htmlForAi(html, opts)}\n`);
	}
}

void main();
