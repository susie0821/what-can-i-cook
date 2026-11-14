// 🤖 Meal planner in My profile: a chat with Claude that knows the user's fridge,
// favorites, history, and dietary needs. The chat goes through a small server
// (worker/meal-planner-worker.js) that keeps the API key secret.

// The server's address, from Cloudflare after setup (see README.md). Not a secret.
const PLANNER_URL = "";
const PLANNER_MAX_MESSAGES = 20;
const PLANNER_MAX_CHARS = 2000;
// How many of today's search results to tell the planner about.
const PLANNER_RESULTS_SHOWN = 20;

const PLANNER_SUGGESTIONS = [
  "Plan 3 light dinners with what's in my fridge",
  "What can I cook tonight in under 20 minutes?",
  "Plan my lunches for this week",
];

// The chat so far: [{ role: "user" | "assistant", content }].
let plannerChat = [];
let plannerBusy = false;

const plannerLog = document.getElementById("planner-log");
const plannerForm = document.getElementById("planner-form");
const plannerInput = document.getElementById("planner-input");
const plannerSend = document.getElementById("planner-send");
const plannerStatus = document.getElementById("planner-status");
const plannerSuggestions = document.getElementById("planner-suggestions");
const plannerReset = document.getElementById("planner-reset");

// A function, so tests can point the planner at a pretend server.
function plannerUrl() {
  return PLANNER_URL;
}

function dishLine(result) {
  const facts = [
    typeof result.calories === "number" ? `${result.calories} kcal` : null,
    typeof result.minutes === "number" ? `${result.minutes} min` : null,
    isLightMeal(result) ? "light meal" : null,
    result.missingLabels?.length ? `needs ${result.missingLabels.join(", ")}` : null,
  ].filter(Boolean);
  return `- ${result.name}${facts.length ? ` (${facts.join(", ")})` : ""}`;
}

function cookbookResults() {
  const haveKeys = userIngredients.map((ingredient) => ingredient.localKey).filter(Boolean);
  return RECIPES.map((recipe) => localToResult(matchRecipe(recipe, INGREDIENTS, haveKeys)));
}

// What the planner is told about this person, as plain text.
function plannerContext() {
  const list = (items) => (items.length > 0 ? items.join(", ") : "none");
  const needs = DIETARY_NEEDS.filter((need) => dietaryNeeds.includes(need.id)).map((need) => need.label);
  const recent = cookedHistory.slice(0, 10).map((entry) => `${entry.name} (${cookedDateText(entry.cookedAt)})`);
  const cookbookIds = new Set(RECIPES.map((recipe) => recipe.id));
  const online = [...shownResults()].sort(compareByEffort).filter((result) => !cookbookIds.has(result.id)).slice(0, PLANNER_RESULTS_SHOWN);
  return [
    `Always in my fridge: ${list(kitchen)}`,
    `Ingredients entered today: ${list(userIngredients.filter((item) => !item.always).map((item) => item.label))}`,
    `Dietary needs and allergies: ${list(needs)}`,
    `Home cuisine: ${homeArea || "not chosen"}`,
    `Favorites: ${list(favorites.map((favorite) => favorite.name))}`,
    `Cooked recently: ${list(recent)}`,
    "",
    "Dishes from the app's own cookbook:",
    ...cookbookResults().filter(fitsDiet).map(dishLine),
    "",
    "Dishes from today's online search:",
    ...(online.length > 0 ? online.map(dishLine) : ["- none (no search yet)"]),
  ].join("\n");
}

// The dish called name, from anywhere the app knows dishes, or null.
function findDishByName(name) {
  const wanted = name.trim().toLowerCase();
  const sameName = (result) => result.name.toLowerCase() === wanted;
  return (
    latestResults.find(sameName) || favorites.find(sameName) || cookedHistory.find(sameName) ||
    cookbookResults().find(sameName) || null
  );
}

// A reply, with [[Dish name]] turned into buttons that open the recipe.
function plannerReplyNode(text) {
  const node = el("div", "planner-message planner-reply");
  for (const [index, part] of text.split(/\[\[([^\]]{1,120})\]\]/).entries()) {
    // Odd parts are what was inside [[ ]].
    if (index % 2 === 0) {
      node.append(part);
      continue;
    }
    const dish = findDishByName(part);
    if (!dish) {
      node.append(el("strong", null, part));
      continue;
    }
    const link = el("button", "planner-dish", part);
    link.type = "button";
    link.title = "Open the recipe";
    link.addEventListener("click", () => openRecipe(dish));
    node.append(link);
  }
  return node;
}

function renderPlanner() {
  plannerLog.replaceChildren(
    ...plannerChat.map((message) =>
      message.role === "user" ? el("div", "planner-message planner-question", message.content) : plannerReplyNode(message.content),
    ),
  );
  plannerSuggestions.hidden = plannerChat.length > 0;
  plannerReset.hidden = plannerChat.length === 0;
  plannerSend.disabled = plannerBusy;
  plannerInput.disabled = plannerBusy;
  plannerLog.scrollTop = plannerLog.scrollHeight;
}

async function askPlanner(question) {
  const text = question.trim();
  if (plannerBusy) {
    return;
  }
  if (text === "") {
    plannerStatus.textContent = "Type a question, or pick one of the suggestions.";
    return;
  }
  if (text.length > PLANNER_MAX_CHARS) {
    plannerStatus.textContent = `Please keep questions under ${PLANNER_MAX_CHARS} characters.`;
    return;
  }
  if (plannerChat.length + 1 > PLANNER_MAX_MESSAGES) {
    plannerStatus.textContent = "This chat is long. Press Start over to begin a new one.";
    return;
  }
  if (!plannerUrl()) {
    plannerStatus.textContent = "The meal planner isn't set up yet (its server address is missing).";
    return;
  }
  plannerChat.push({ role: "user", content: text });
  plannerBusy = true;
  plannerInput.value = "";
  plannerStatus.textContent = "Planning…";
  renderPlanner();
  const answer = await requestPlan();
  if (answer.reply) {
    plannerChat.push({ role: "assistant", content: answer.reply });
    plannerStatus.textContent = "";
  } else {
    // Take the question back out, so the chat still takes turns and it can be asked again.
    plannerChat.pop();
    plannerInput.value = text;
    plannerStatus.textContent = answer.error;
  }
  plannerBusy = false;
  renderPlanner();
}

// Sends the chat to the server. Returns { reply } or { error } with a message for the user.
async function requestPlan() {
  let response;
  try {
    response = await fetch(plannerUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: plannerChat, context: plannerContext() }),
    });
  } catch {
    return { error: "Couldn't reach the planner. Check your internet connection and try again." };
  }
  const answer = await response.json().catch(() => ({}));
  if (!response.ok || typeof answer.reply !== "string" || answer.reply.trim() === "") {
    return { error: typeof answer.error === "string" ? answer.error : "The planner couldn't answer. Try again later." };
  }
  return { reply: answer.reply };
}

for (const suggestion of PLANNER_SUGGESTIONS) {
  const button = el("button", "chip planner-suggestion", suggestion);
  button.type = "button";
  button.addEventListener("click", () => askPlanner(suggestion));
  plannerSuggestions.append(button);
}

plannerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  askPlanner(plannerInput.value);
});

plannerReset.addEventListener("click", () => {
  plannerChat = [];
  plannerStatus.textContent = "";
  renderPlanner();
  plannerInput.focus();
});

renderPlanner();
