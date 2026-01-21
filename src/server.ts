import { serve } from "bun";
import { readdirSync } from "node:fs";
import { ConsoleRom } from "./types/ConsoleRom";
import FlexSearch from "flexsearch";

const PORT = process.env.PORT ?? 8088;
const CONSOLE_ROMS_PATH = process.env.CONSOLE_ROMS_PATH ?? "./data/console-sources";
const searchIndex = new FlexSearch.Index({
  tokenize: "forward",
  cache: true,
  resolution: 9,
});
console.log("parsing files...");
var files = readdirSync(CONSOLE_ROMS_PATH);
const romsBySlug: Map<string, ConsoleRom> = new Map();
for(const file of files){
    var fileContent = await Bun.file(`${CONSOLE_ROMS_PATH}/${file}`,{
        endings:"native"
    }).json();
    for(const rom of fileContent.games as ConsoleRom[]){
        romsBySlug.set(rom.slug, rom);
        searchIndex.add(rom.slug, rom.name);
    }
    (fileContent as any).games = null;

}
console.log(`Loaded ${romsBySlug.size} roms.`);



function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

serve({
  port: PORT,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/search" && req.method === "GET") {
        console.time("search roms");
        const q = (url.searchParams.get("q") ?? "").trim();

      if (!q) {
        return json({ error: "missing query param ?q=" }, 400);
      }

      const slugs = searchIndex.search(q,{
        limit: 170
      }) as string[];


      const results = slugs
        .map((slug) => romsBySlug.get(slug))
        .filter(Boolean);
      console.timeEnd("search roms");
      return json(results);
    }

    if (url.pathname === "/health") {
      return json({ ok: true });
    }

    return json({ error: "not found" }, 404);
  },
});

console.log(`Bun API running at http://localhost:${PORT}`);
