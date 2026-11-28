import {
  discoverMoods,
  scrapeMood,
  saveMoodData,
  loadGlobalTracks,
  loadMoodsIndex,
  saveMoodsIndex,
} from "./scrapeMood.ts";
import type { MoodMeta } from "../src/lib/types.ts";

async function main() {
  console.log("======================================================");
  console.log("  Repeer — Batch Scraping Pipeline for All Moods");
  console.log("======================================================");

  console.log("\n1. Querying YouTube Music Innertube API for latest moods...");
  // Live network query to FEmusic_moods_and_genres
  const moods = await discoverMoods();
  console.log(`Discovered ${moods.length} active moods in current rotation:`);
  for (const m of moods) {
    console.log(` - ${m.title} (${m.slug})`);
  }

  const tracksDict = loadGlobalTracks();
  console.log(
    `\nExisting unique ATV tracks in database: ${Object.keys(tracksDict).length}`,
  );

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < moods.length; i++) {
    const m = moods[i];
    console.log(`\n------------------------------------------------------`);
    console.log(
      `[${i + 1}/${moods.length}] Processing mood: ${m.title} (${m.slug})`,
    );
    console.log(`------------------------------------------------------`);

    try {
      const result = await scrapeMood(
        m.slug,
        { title: m.title, params: m.params },
        tracksDict,
      );

      saveMoodData(result);
      successCount++;
    } catch (err: any) {
      console.error(`Error scraping mood ${m.title}: ${err.message}`);
      failCount++;
    }

    // Gentle sleep between moods
    if (i < moods.length - 1) {
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  const allIndexed = loadMoodsIndex();

  // Re-order moods.json to reflect the exact newly discovered rotation
  const orderedMoods: MoodMeta[] = [];
  for (const m of moods) {
    const found = allIndexed.find((f) => f.slug === m.slug);
    if (found) {
      orderedMoods.push(found);
    }
  }

  // Preserve any older catalogs at the end so no data is lost
  for (const existing of allIndexed) {
    if (!orderedMoods.some((o) => o.slug === existing.slug)) {
      orderedMoods.push(existing);
    }
  }

  saveMoodsIndex(orderedMoods);

  console.log("\n======================================================");
  console.log("  Batch Scraping Complete!");
  console.log(`  Successful Moods: ${successCount}`);
  console.log(`  Failed Moods: ${failCount}`);
  console.log(
    `  Total Unique ATV Tracks in Database: ${Object.keys(tracksDict).length}`,
  );
  console.log(`  Total Indexed Moods: ${orderedMoods.length}`);
  console.log("======================================================\n");
}

main().catch((err) => {
  console.error("Fatal error in batch scraper:", err);
  process.exit(1);
});
