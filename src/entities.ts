const NAMED_ENTITIES: Readonly<Record<string, string>> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	"#39": "'",
	nbsp: " ",
	ndash: "\u2013",
	mdash: "\u2014",
	lsquo: "\u2018",
	rsquo: "\u2019",
	sbquo: "\u201a",
	ldquo: "\u201c",
	rdquo: "\u201d",
	bdquo: "\u201e",
	bull: "\u2022",
	hellip: "\u2026",
	prime: "\u2032",
	Prime: "\u2033",
	lsaquo: "\u2039",
	rsaquo: "\u203a",
	oline: "\u203e",
	frasl: "\u2044",
	euro: "\u20ac",
	trade: "\u2122",
	larr: "\u2190",
	uarr: "\u2191",
	rarr: "\u2192",
	darr: "\u2193",
	harr: "\u2194",
	crarr: "\u21b5",
	lArr: "\u21d0",
	uArr: "\u21d1",
	rArr: "\u21d2",
	dArr: "\u21d3",
	hArr: "\u21d4",
	forall: "\u2200",
	part: "\u2202",
	exist: "\u2203",
	empty: "\u2205",
	nabla: "\u2207",
	isin: "\u2208",
	notin: "\u2209",
	ni: "\u220b",
	prod: "\u220f",
	sum: "\u2211",
	minus: "\u2212",
	lowast: "\u2217",
	radic: "\u221a",
	prop: "\u221d",
	infin: "\u221e",
	ang: "\u2220",
	and: "\u2227",
	or: "\u2228",
	cap: "\u2229",
	cup: "\u222a",
	int: "\u222b",
	there4: "\u2234",
	sim: "\u223c",
	cong: "\u2245",
	asymp: "\u2248",
	ne: "\u2260",
	equiv: "\u2261",
	le: "\u2264",
	ge: "\u2265",
	sub: "\u2282",
	sup: "\u2283",
	nsub: "\u2284",
	sube: "\u2286",
	supe: "\u2287",
	oplus: "\u2295",
	otimes: "\u2297",
	perp: "\u22a5",
	sdot: "\u22c5",
	copy: "\u00a9",
	reg: "\u00ae",
	deg: "\u00b0",
	plusmn: "\u00b1",
	sup2: "\u00b2",
	sup3: "\u00b3",
	acute: "\u00b4",
	micro: "\u00b5",
	para: "\u00b6",
	middot: "\u00b7",
	cedil: "\u00b8",
	sup1: "\u00b9",
	ordm: "\u00ba",
	raquo: "\u00bb",
	laquo: "\u00ab",
	frac14: "\u00bc",
	frac12: "\u00bd",
	frac34: "\u00be",
	iquest: "\u00bf",
	times: "\u00d7",
	divide: "\u00f7",
};

const ENTITY_PATTERN =
	/&(#x[0-9a-fA-F]+|#X[0-9a-fA-F]+|#[0-9]+|[a-zA-Z0-9]+);/g;

function codePointToChar(codePoint: number): string {
	// Reject invalid code points and UTF-16 lone surrogates
	if (
		!Number.isInteger(codePoint) ||
		codePoint <= 0 ||
		codePoint > 0x10ffff ||
		(codePoint >= 0xd800 && codePoint <= 0xdfff)
	) {
		return "\ufffd";
	}
	return String.fromCodePoint(codePoint);
}

/**
 * Decodes named, decimal numeric, and hexadecimal numeric HTML entities in a string.
 */
export function decodeEntities(input: string): string {
	if (!input.includes("&")) {
		return input;
	}

	return input.replace(ENTITY_PATTERN, (match, token: string) => {
		if (token.startsWith("#x") || token.startsWith("#X")) {
			const parsed = Number.parseInt(token.slice(2), 16);
			return codePointToChar(parsed);
		}
		if (token.startsWith("#")) {
			const parsed = Number.parseInt(token.slice(1), 10);
			return codePointToChar(parsed);
		}
		const named = NAMED_ENTITIES[token];
		return named !== undefined ? named : match;
	});
}
