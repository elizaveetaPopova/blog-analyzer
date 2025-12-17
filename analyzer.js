import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

const articleLinks = [
  "https://practicum.yandex.ru/b2b/blog/kak-zashchitit-kommercheskuyu-tajnu/",
  "https://practicum.yandex.ru/b2b/blog/kak-ocenit-ehffektivnost-obucheniya-sotrudnikov/",
  "https://practicum.yandex.ru/b2b/blog/kak-vnedrit-kpi-v-kompanii/",
  "https://practicum.yandex.ru/b2b/blog/trendy-korporativnogo-obuchyeniya-v-2026-godu/",
  "https://practicum.yandex.ru/b2b/blog/obuchenie-personala-na-rabochem-meste/",
  "https://practicum.yandex.ru/b2b/blog/sozdanie-korporativnoj-bazy-znanij/",
  "https://practicum.yandex.ru/b2b/blog/chto-dolzhen-umet-rukovoditel/",
  "https://practicum.yandex.ru/b2b/blog/model-kompetencij/",
  "https://practicum.yandex.ru/b2b/blog/ocenka-personala-kakie-est-metody-i-instrumenty/",
  "https://practicum.yandex.ru/b2b/blog/hanting-sotrudnikov/",
  "https://practicum.yandex.ru/b2b/blog/ai-v-biznese/",
  "https://practicum.yandex.ru/b2b/blog/iskusstvennyj-intellekt-v-obrazovanii/",
  "https://practicum.yandex.ru/b2b/blog/individualnyj-plan-razvitiya-sotrudnika/",
  "https://practicum.yandex.ru/b2b/blog/assesment-centr/",
  "https://practicum.yandex.ru/b2b/blog/hipo/",
  "https://practicum.yandex.ru/b2b/blog/rotaciya-kadrov-ponyatie-i-celi/",
  "https://practicum.yandex.ru/b2b/blog/profil-dolzhnosti/",
  "https://practicum.yandex.ru/b2b/blog/upravlenie-udalennymi-komandami/",
  "https://practicum.yandex.ru/b2b/blog/kak-organizovat-obuchenie-personala/",
  "https://practicum.yandex.ru/b2b/blog/motivaciya-personala/",
  "https://practicum.yandex.ru/b2b/blog/model-kirkpatrika-i-drugie-metody-otsenki-effektivnosti-obucheniya/",
  "https://practicum.yandex.ru/b2b/blog/professionalnoe-razvitie-sotrudnikov/",
];

async function scrapeRecommendations(page, url) {
  console.log(`\n📄 Анализ статьи: ${url}`);

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });

    const title = await page.title();
    console.log(`Заголовок: ${title}`);

    const hasBlock = await page.$("#more-cards, .ArticleRecommendations");
    console.log(`Блок рекомендаций найден: ${!!hasBlock}`);

    if (!hasBlock) {
      return { url, recommendations: [] };
    }

    await new Promise((r) => setTimeout(r, 2000));

    const recommendations = await page.evaluate(() => {
      const blocks = document.querySelectorAll(
        "#more-cards [role='link'], .ArticleRecommendations [role='link']"
      );

      return Array.from(blocks).map((el) => {
        const link = el.getAttribute("data-href") || "";
        const title =
          el.querySelector("h2, .lc-text-block_size_s24")?.innerText?.trim() ||
          "";
        const desc =
          el.querySelector(".lc-text-block_size_s16")?.innerText?.trim() || "";
        return { title, desc, link };
      });
    });

    console.log(`Найдено рекомендаций: ${recommendations.length}`);

    return { url, recommendations };
  } catch (err) {
    console.error(`Ошибка: ${err.message}`);
    return { url, recommendations: [] };
  }
}

async function run() {
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();

  const allResults = [];
  for (const link of articleLinks) {
    const result = await scrapeRecommendations(page, link);
    allResults.push(result);
  }

  await browser.close();

  const jsonPath = path.resolve("recommendations.json");
  fs.writeFileSync(jsonPath, JSON.stringify(allResults, null, 2), "utf8");

  console.log("\n Готово. Результаты сохранены в recommendations.json");

  // Подсчёт упоминаний каждой статьи
  const mentionCount = {};
  articleLinks.forEach((link) => (mentionCount[link] = 0));

  allResults.forEach((article) => {
    article.recommendations.forEach((rec) => {
      if (articleLinks.includes(rec.link)) {
        mentionCount[rec.link] += 1;
      }
    });
  });

  console.table(mentionCount);
}

run();
