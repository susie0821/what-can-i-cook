// 🎉 Festival of the day on the home page: a festival somewhere in the world today (or the
// next one coming up), and what people there typically eat. Tapping a food with a search
// term looks up that dish by name.
//
// Written by hand (no free online source lists festivals with their foods). Fixed-date
// festivals use `every: "MM-DD"`; ones that move each year list their 2026 and 2027 dates.
// Moon-based dates (marked moon: true) can shift by a day where the moon is sighted.
// A food's `search` is only set when TheMealDB or our cookbook has a dish for it (checked
// 2026-11-11), so tapping it always finds something.

const FESTIVALS = [
  {
    name: "New Year (Shōgatsu)", country: "Japan", every: "01-01",
    about: "Families start the year with osechi, boxes of small dishes that each wish for luck.",
    foods: [{ name: "Osechi boxes" }, { name: "Ozōni rice-cake soup" }, { name: "Sushi", search: "sushi" }],
  },
  {
    name: "Burns Night", country: "Scotland", every: "01-25",
    about: "A supper for the poet Robert Burns, with poems read out over the haggis.",
    foods: [{ name: "Haggis" }, { name: "Neeps and tatties" }, { name: "Sticky toffee pudding", search: "toffee" }],
  },
  {
    name: "La Chandeleur", country: "France", every: "02-02",
    about: "Candlemas: people flip crêpes, holding a coin in the other hand for luck.",
    foods: [{ name: "Crêpes", search: "pancakes" }],
  },
  {
    name: "Lunar New Year", country: "China", dates: ["2026-02-17", "2027-02-06"], moon: true,
    about: "The biggest family reunion of the year, with a big dinner on New Year's Eve.",
    foods: [{ name: "Dumplings", search: "dumplings" }, { name: "Steamed whole fish", search: "steamed fish" }, { name: "Nian gao rice cake" }],
  },
  {
    name: "Lantern Festival", country: "China", dates: ["2026-03-03", "2027-02-20"], moon: true,
    about: "The last night of the New Year celebrations, under the first full moon and lanterns.",
    foods: [{ name: "Tangyuan rice balls", search: "rice balls" }],
  },
  {
    name: "Hinamatsuri (Girls' Day)", country: "Japan", every: "03-03",
    about: "Families display dolls and wish their daughters health and happiness.",
    foods: [{ name: "Chirashi sushi", search: "sushi" }, { name: "Hishi mochi" }],
  },
  {
    name: "Holi", country: "India", dates: ["2026-03-04", "2027-03-22"], moon: true,
    about: "The festival of colors: people throw colored powder and welcome spring.",
    foods: [{ name: "Gujiya pastries" }, { name: "Thandai milk drink" }, { name: "Dahi bhalla" }],
  },
  {
    name: "St. Patrick's Day", country: "Ireland", every: "03-17",
    about: "Ireland's national day, with parades and plenty of green.",
    foods: [{ name: "Irish stew", search: "irish stew" }, { name: "Corned beef and cabbage", search: "corned beef" }, { name: "Soda bread" }],
  },
  {
    name: "Eid al-Fitr", country: "Muslim countries", dates: ["2026-03-20", "2027-03-10"], moon: true,
    about: "The feast at the end of Ramadan's month of fasting, shared with family and neighbors.",
    foods: [{ name: "Baklava", search: "baklava" }, { name: "Biryani", search: "biryani" }, { name: "Ma'amoul date cookies" }],
  },
  {
    name: "Passover", country: "Israel", dates: ["2026-04-01", "2027-04-21"], moon: true,
    about: "The Seder meal retells the story of the Exodus from Egypt.",
    foods: [{ name: "Matzo ball soup" }, { name: "Brisket", search: "brisket" }, { name: "Charoset" }],
  },
  {
    name: "Easter", country: "United Kingdom", dates: ["2026-04-05", "2027-03-28"],
    about: "A spring holiday with family lunches and chocolate eggs for children.",
    foods: [{ name: "Roast lamb", search: "lamb" }, { name: "Hot cross buns" }, { name: "Chocolate eggs" }],
  },
  {
    name: "Songkran", country: "Thailand", every: "04-13",
    about: "Thai New Year, celebrated with huge water fights in the streets.",
    foods: [{ name: "Mango sticky rice", search: "mango" }, { name: "Khao chae (rice in cool water)" }],
  },
  {
    name: "Cinco de Mayo", country: "Mexico", every: "05-05",
    about: "Remembers the 1862 Battle of Puebla; celebrated most of all in Puebla and the USA.",
    foods: [{ name: "Tacos", search: "tacos" }, { name: "Mole poblano" }, { name: "Churros", search: "churros" }],
  },
  {
    name: "Eid al-Adha", country: "Muslim countries", dates: ["2026-05-27", "2027-05-16"], moon: true,
    about: "The feast of sacrifice; meat is shared with family, friends, and people in need.",
    foods: [{ name: "Lamb tagine", search: "lamb tagine" }, { name: "Kebabs", search: "kebab" }, { name: "Biryani", search: "biryani" }],
  },
  {
    name: "Dragon Boat Festival", country: "China", dates: ["2026-06-19", "2027-06-09"], moon: true,
    about: "Dragon boat races remember the poet Qu Yuan.",
    foods: [{ name: "Zongzi (sticky rice in bamboo leaves)" }, { name: "Salted duck eggs" }],
  },
  {
    name: "Independence Day", country: "USA", every: "07-04",
    about: "Fireworks, parades, and backyard barbecues.",
    foods: [{ name: "Burgers", search: "burgers" }, { name: "Apple pie", search: "apple pie" }, { name: "Corn on the cob" }],
  },
  {
    name: "Bastille Day", country: "France", every: "07-14",
    about: "France's national day, with a military parade in Paris and fireworks.",
    foods: [{ name: "Crêpes", search: "pancakes" }, { name: "Ratatouille" }, { name: "Baguette and cheese" }],
  },
  {
    name: "Independence Day", country: "Mexico", every: "09-16",
    about: "Starts the night before with the cry of '¡Viva México!' in every town square.",
    foods: [{ name: "Pozole soup" }, { name: "Chiles en nogada" }, { name: "Flan", search: "flan" }],
  },
  {
    name: "Oktoberfest begins", country: "Germany", dates: ["2026-09-19", "2027-09-18"],
    about: "Munich's two-week folk festival, famous for its beer tents.",
    foods: [{ name: "Sausages", search: "sausages" }, { name: "Roast chicken", search: "roast chicken" }, { name: "Pretzels" }],
  },
  {
    name: "Mid-Autumn Festival", country: "China", dates: ["2026-09-25", "2027-09-15"], moon: true,
    about: "Families gather to admire the full moon together.",
    foods: [{ name: "Mooncakes" }, { name: "Pomelo" }],
  },
  {
    name: "Chuseok", country: "South Korea", dates: ["2026-09-25", "2027-09-15"], moon: true,
    about: "Korean harvest festival: families visit their hometowns and honor their ancestors.",
    foods: [{ name: "Songpyeon rice cakes" }, { name: "Japchae noodles" }, { name: "Jeon pancakes", search: "pancakes" }],
  },
  {
    name: "Thanksgiving", country: "Canada", dates: ["2026-10-12", "2027-10-11"],
    about: "A harvest celebration on the second Monday of October.",
    foods: [{ name: "Roast turkey", search: "turkey" }, { name: "Pumpkin pie", search: "pumpkin pie" }],
  },
  {
    name: "Halloween", country: "USA", every: "10-31",
    about: "Costumes, carved pumpkins, and trick-or-treating.",
    foods: [{ name: "Pumpkin pie", search: "pumpkin pie" }, { name: "Candy apples" }],
  },
  {
    name: "Day of the Dead", country: "Mexico", every: "11-01",
    about: "Families build altars and welcome back the spirits of loved ones (Nov 1–2).",
    foods: [{ name: "Pan de muerto" }, { name: "Tamales" }, { name: "Hot chocolate" }],
  },
  {
    name: "Bonfire Night", country: "United Kingdom", every: "11-05",
    about: "Bonfires and fireworks remember the failed Gunpowder Plot of 1605.",
    foods: [{ name: "Toffee apples" }, { name: "Jacket potatoes" }, { name: "Parkin cake" }],
  },
  {
    name: "Diwali", country: "India", dates: ["2026-11-08", "2027-10-29"], moon: true,
    about: "The festival of lights: oil lamps, fireworks, and boxes of sweets for friends.",
    foods: [{ name: "Ladoo sweets" }, { name: "Samosas" }, { name: "Kheer rice pudding" }],
  },
  {
    name: "St. Martin's Day", country: "Germany", every: "11-11",
    about: "Children walk through the streets with lanterns, and families share a roast goose.",
    foods: [{ name: "Roast goose" }, { name: "Red cabbage", search: "red cabbage" }, { name: "Potato dumplings", search: "dumplings" }],
  },
  {
    name: "Thanksgiving", country: "USA", dates: ["2026-11-26", "2027-11-25"],
    about: "A family feast on the fourth Thursday of November.",
    foods: [{ name: "Roast turkey", search: "turkey" }, { name: "Pumpkin pie", search: "pumpkin pie" }, { name: "Pecan pie", search: "pecan" }],
  },
  {
    name: "Hanukkah begins", country: "Israel", dates: ["2026-12-04", "2027-12-24"], moon: true,
    about: "Eight nights of candles; foods fried in oil remember the oil that lasted eight days.",
    foods: [{ name: "Latkes", search: "latkes" }, { name: "Sufganiyot doughnuts", search: "doughnuts" }],
  },
  {
    name: "St. Lucia's Day", country: "Sweden", every: "12-13",
    about: "Girls in white with candle crowns bring light to the darkest time of year.",
    foods: [{ name: "Saffron buns (lussekatter)" }, { name: "Gingerbread", search: "gingerbread" }],
  },
  {
    name: "Winter Solstice (Dongzhi)", country: "China", dates: ["2026-12-22", "2027-12-22"],
    about: "The longest night: families gather, and 'winter is as big as the New Year'.",
    foods: [{ name: "Tangyuan rice balls", search: "rice balls" }, { name: "Dumplings", search: "dumplings" }],
  },
  {
    name: "Christmas Eve (Feast of the Seven Fishes)", country: "Italy", every: "12-24",
    about: "Many Italian families eat several seafood dishes and no meat on Christmas Eve.",
    foods: [{ name: "Seafood dishes", search: "seafood" }, { name: "Fried fish" }, { name: "Panettone" }],
  },
  {
    name: "Christmas", country: "United Kingdom", every: "12-25",
    about: "A big family lunch, crackers, and a paper crown for everyone.",
    foods: [{ name: "Roast turkey", search: "turkey" }, { name: "Christmas pudding", search: "christmas pudding" }, { name: "Mince pies", search: "mince pies" }],
  },
  {
    name: "New Year's Eve", country: "Spain", every: "12-31",
    about: "At midnight, people eat 12 grapes, one at each stroke of the clock, for 12 lucky months.",
    foods: [{ name: "12 grapes" }, { name: "Churros with chocolate", search: "churros" }],
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;
// How far ahead to look for the next festival.
const FESTIVAL_LOOKAHEAD_DAYS = 400;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// The festival's date in a year, or null if it isn't known for that year.
function festivalDate(festival, year) {
  if (festival.every) {
    const [month, day] = festival.every.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  const listed = festival.dates.find((text) => text.startsWith(`${year}-`));
  if (!listed) {
    return null;
  }
  const [, month, day] = listed.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Festivals on the given day; or, if there are none, the next day that has any.
// Returns { days, festivals }, with days = 0 for today.
function festivalsAround(today) {
  const start = startOfDay(today);
  for (let offset = 0; offset <= FESTIVAL_LOOKAHEAD_DAYS; offset++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const found = FESTIVALS.filter((festival) => festivalDate(festival, day.getFullYear())?.getTime() === day.getTime());
    if (found.length > 0) {
      return { days: offset, date: day, festivals: found };
    }
  }
  return { days: null, date: null, festivals: [] };
}

const festivalCard = document.getElementById("festival-card");

// Looks the dish up by name, like typing it in "By dish name", then shows the results.
function searchFestivalFood(term) {
  setSearchMode("name");
  input.value = term;
  nameQuery = term;
  latestSearch = runNameSearch();
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function festivalBlock(festival) {
  const block = el("div", "festival");
  block.append(el("p", "festival-name", `${festival.name} · ${festival.country}`));
  block.append(el("p", "festival-about", festival.about));
  const foods = el("div", "festival-foods");
  foods.append(el("span", "festival-foods-label", "People typically eat:"));
  for (const food of festival.foods) {
    if (food.search) {
      const button = el("button", "chip festival-food");
      button.append(pixelIcon("search"), ` ${food.name}`);
      button.type = "button";
      button.title = `Find recipes for ${food.name}`;
      button.addEventListener("click", () => searchFestivalFood(food.search));
      foods.append(button);
    } else {
      foods.append(el("span", "festival-food festival-food-plain", food.name));
    }
  }
  block.append(foods);
  if (festival.moon) {
    block.append(el("p", "festival-note", "Moon-based date: it moves every year and can differ by a day between places."));
  }
  return block;
}

function renderFestival(today = new Date()) {
  const { days, date, festivals } = festivalsAround(today);
  festivalCard.replaceChildren();
  festivalCard.hidden = festivals.length === 0;
  if (festivals.length === 0) {
    return;
  }
  // The 🎉 stays an emoji (Shuchen preferred it to the pixel popper, firework, and lantern).
  const when =
    days === 0
      ? "🎉 Today around the world"
      : `🎉 Coming up in ${days} day${days === 1 ? "" : "s"} (${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })})`;
  festivalCard.append(el("h2", "festival-when", when), ...festivals.map(festivalBlock));
}

renderFestival();
