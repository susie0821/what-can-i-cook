// 👥 Community (first sketch): a feed of dishes people have made, in its own panel opened from
// the button under My profile.
// For now the posts are samples plus the user's own, kept only in this browser; sharing with
// other people needs an online database, which comes later. Loaded after app.js.

const COMMUNITY_POSTS_KEY = "what-can-i-cook-community-posts";
const COMMUNITY_LIKES_KEY = "what-can-i-cook-community-likes";
const COMMUNITY_COMMENTS_KEY = "what-can-i-cook-community-comments";

// Made-up posts so the feed has something to show. Each names a dish in our own cookbook.
// The feed changes every day (Shuchen's choice): each day shows the next few from this pool.
const SAMPLE_POOL = [
  { author: "Mei", recipeId: "tomato-egg", note: "Added a spoon of ketchup like my mom does. 10 minutes, done!" },
  { author: "Jordan", recipeId: "mapo-tofu", note: "First time cooking with Sichuan peppercorns. My lips are still tingling." },
  { author: "Aiko", recipeId: "egg-fried-rice", note: "Used yesterday's rice, it really is better." },
  { author: "Sam", recipeId: "cola-wings", note: "My roommates finished these before I sat down." },
  { author: "Lina", recipeId: "steamed-egg", note: "Covered the bowl with a plate and it came out silky smooth." },
  { author: "Wei", recipeId: "scallion-oil-noodles", note: "Five ingredients and it smells like my grandma's kitchen." },
  { author: "Priya", recipeId: "smashed-cucumber", note: "Perfect on a hot day. I added extra chili oil." },
  { author: "Diego", recipeId: "spanish-tortilla", note: "Flipping it was scary, but it worked!" },
  { author: "Hana", recipeId: "oyakodon", note: "Dinner in 20 minutes after a long lab." },
  { author: "Chris", recipeId: "kung-pao-chicken", note: "Went easy on the chilies this time. Still great." },
  { author: "Yuki", recipeId: "pork-cabbage-dumplings", note: "Folded 40 dumplings with friends. Froze half for later." },
  { author: "Alex", recipeId: "garlic-broccoli", note: "Even my little brother ate his broccoli." },
  { author: "Lin", recipeId: "red-braised-pork", note: "Took a while, but so worth it." },
  { author: "Maya", recipeId: "kimchi-fried-rice", note: "Topped it with a runny egg. Highly recommend." },
  { author: "Tom", recipeId: "congee", note: "Made this when I had a cold. Felt better right away." },
  { author: "Rui", recipeId: "egg-tarts", note: "Store-bought pastry and they still disappeared in an hour." },
];
const SAMPLE_POSTS_PER_DAY = 3;

// Days since 1970 in the user's own time zone, so the feed changes at their midnight.
// (DAY_MS comes from festivals.js, loaded before this file.)
function localDayNumber(date) {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60 * 1000) / DAY_MS);
}

// Made-up replies, so some sample posts already have a conversation going.
const SAMPLE_COMMENTS = [
  { author: "Kai", text: "This looks so good!" },
  { author: "Mei", text: "Trying this tonight." },
  { author: "Jordan", text: "How long did it take you?" },
  { author: "Lina", text: "My mom makes it the same way." },
  { author: "Sam", text: "Saving this one." },
  { author: "Aiko", text: "Did you use fresh or dried chilies?" },
  { author: "Wei", text: "Next time add a little sugar, trust me." },
];

// 0, 1, or 2 sample comments for a sample post, the same all day.
function sampleCommentsFor(day, slot) {
  const count = (day + slot) % 3;
  return Array.from({ length: count }, (_, k) => SAMPLE_COMMENTS[(day * 2 + slot * 3 + k) % SAMPLE_COMMENTS.length]);
}

// Today's new sample posts, then yesterday's. The same day always shows the same posts.
function dailySamplePosts(now = new Date()) {
  const today = localDayNumber(now);
  const posts = [];
  for (const [daysAgo, whenText] of [[0, "Today"], [1, "Yesterday"]]) {
    const day = today - daysAgo;
    for (let i = 0; i < SAMPLE_POSTS_PER_DAY; i++) {
      const poolIndex = (day * SAMPLE_POSTS_PER_DAY + i) % SAMPLE_POOL.length;
      // Older posts have had more time to collect likes.
      const likes = 2 + ((day * 7 + i * 5) % 9) + daysAgo * 6;
      posts.push({ ...SAMPLE_POOL[poolIndex], id: `sample-${day}-${poolIndex}`, likes, whenText, sampleComments: sampleCommentsFor(day, i) });
    }
  }
  return posts;
}

let communityPosts = loadCommunityList(COMMUNITY_POSTS_KEY);
let communityLikes = loadCommunityList(COMMUNITY_LIKES_KEY);
// The user's own comments: { postId, text, at }, oldest first.
let communityComments = loadCommunityList(COMMUNITY_COMMENTS_KEY);
// Posts whose comments are showing, so they stay open when the feed is redrawn (after a like).
const openCommentPosts = new Set();
const COMMENT_MAX_LENGTH = 300;

function loadCommunityList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveCommunityList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage full or blocked: the change still shows until the page is reloaded.
  }
}

// Opens a dish from our own cookbook, marking what the user is missing.
function openCookbookRecipe(recipe) {
  const haveKeys = userIngredients.map((ingredient) => ingredient.localKey);
  const missingKeys = recipe.ingredients
    .filter((item) => !item.optional && !INGREDIENTS[item.key].staple && !haveKeys.includes(item.key))
    .map((item) => item.key);
  const matchedKeys = recipe.ingredients.map((item) => item.key).filter((key) => haveKeys.includes(key));
  openRecipe(localToResult({ recipe, matchedKeys, missingKeys }));
}

// A post's recipe is saved as a small reference: { type: "cookbook", id } for our own dishes,
// { type: "mine", id } for My recipes, or { type: "saved", result } for a dish from My favorites
// or History (online dishes included), which keeps the copy the app already saved.
// Returns a function that opens it, or null if it can't be found any more (a deleted recipe).
function recipeOpener(ref) {
  if (ref?.type === "cookbook") {
    const recipe = RECIPES.find((candidate) => candidate.id === ref.id);
    return recipe ? () => openCookbookRecipe(recipe) : null;
  }
  if (ref?.type === "mine") {
    const recipe = myRecipes.find((candidate) => candidate.id === ref.id);
    return recipe ? () => openRecipe(myRecipeToResult(recipe)) : null;
  }
  if (ref?.type === "saved" && ref.result?.name) {
    return () => openRecipe(ref.result);
  }
  return null;
}

// Every dish the user can attach to a post, the user's own first, without repeated names.
function shareableDishes() {
  const dishes = [
    ...myRecipes.map((recipe) => ({ name: recipe.name, where: "My recipe", ref: { type: "mine", id: recipe.id } })),
    ...favorites.map((result) => ({ name: result.name, where: "Favorite", ref: { type: "saved", result } })),
    ...cookedHistory.map((result) => ({ name: result.name, where: "Made before", ref: { type: "saved", result } })),
    ...RECIPES.map((recipe) => ({ name: recipe.name, where: "Our cookbook", ref: { type: "cookbook", id: recipe.id } })),
  ];
  const seen = new Set();
  return dishes.filter((dish) => {
    const key = dish.name.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function communityPostCard(post) {
  // Posts from before recipes could be picked only had a cookbook recipeId.
  const ref = post.recipeRef ?? (post.recipeId ? { type: "cookbook", id: post.recipeId } : null);
  const openPostRecipe = recipeOpener(ref);
  const recipe = RECIPES.find((candidate) => candidate.id === post.recipeId);
  const card = el("article", "community-post");

  const header = el("div", "community-post-header");
  header.append(el("span", "community-avatar", post.author.charAt(0).toUpperCase()));
  const who = el("div", "community-who");
  who.append(el("span", "community-author", post.author), el("span", "community-when", post.whenText));
  header.append(who);
  card.append(header);

  card.append(el("p", "community-dish", post.dishName || recipe?.name || "A dish"));
  if (post.note) {
    card.append(el("p", "community-note", post.note));
  }

  const actions = el("div", "community-actions");
  const liked = communityLikes.includes(post.id);
  const likeButton = el("button", "community-like");
  likeButton.type = "button";
  likeButton.setAttribute("aria-pressed", String(liked));
  likeButton.append(heartIcon(liked), ` ${post.likes + (liked ? 1 : 0)}`);
  likeButton.addEventListener("click", () => {
    communityLikes = liked ? communityLikes.filter((id) => id !== post.id) : [...communityLikes, post.id];
    saveCommunityList(COMMUNITY_LIKES_KEY, communityLikes);
    renderCommunity();
  });
  actions.append(likeButton);

  const comments = [
    ...(post.sampleComments || []),
    ...communityComments.filter((comment) => comment.postId === post.id).map((comment) => ({ author: "You", text: comment.text })),
  ];
  const commentsOpen = openCommentPosts.has(post.id);
  const commentButton = el("button", "community-like community-comment-button");
  commentButton.type = "button";
  commentButton.setAttribute("aria-expanded", String(commentsOpen));
  commentButton.setAttribute("aria-label", `Comments (${comments.length})`);
  commentButton.append(pixelIcon("comment"), ` ${comments.length}`);
  commentButton.addEventListener("click", () => {
    if (commentsOpen) {
      openCommentPosts.delete(post.id);
    } else {
      openCommentPosts.add(post.id);
    }
    renderCommunity();
    if (!commentsOpen) {
      document.querySelector(`[data-post-id="${post.id}"] .community-comment-input`)?.focus();
    }
  });
  actions.append(commentButton);

  if (openPostRecipe) {
    const tryButton = el("button", "link-button community-try");
    tryButton.type = "button";
    tryButton.append(pixelIcon("bowl"), " See the recipe");
    tryButton.addEventListener("click", openPostRecipe);
    actions.append(tryButton);
  }
  card.append(actions);
  card.dataset.postId = post.id;
  if (commentsOpen) {
    card.append(commentSection(post.id, comments));
  }
  return card;
}

// The comments under a post, then a box to add one.
function commentSection(postId, comments) {
  const section = el("div", "community-comments");
  if (comments.length === 0) {
    section.append(el("p", "profile-empty", "No comments yet. Be the first!"));
  }
  for (const comment of comments) {
    const row = el("p", "community-comment");
    row.append(el("span", "community-comment-author", comment.author), ` ${comment.text}`);
    section.append(row);
  }

  const form = el("form", "community-comment-form");
  const input = el("input", "community-comment-input");
  input.type = "text";
  input.maxLength = COMMENT_MAX_LENGTH;
  input.placeholder = "Write a comment…";
  input.setAttribute("aria-label", "Write a comment");
  const send = el("button", "primary-button", "Post");
  send.type = "submit";
  const message = el("p", "kitchen-message");
  message.setAttribute("role", "status");
  form.append(input, send);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      message.textContent = "Type something first.";
      input.focus();
      return;
    }
    communityComments = [...communityComments, { postId, text, at: new Date().toISOString() }];
    saveCommunityList(COMMUNITY_COMMENTS_KEY, communityComments);
    renderCommunity();
    document.querySelector(`[data-post-id="${postId}"] .community-comment-input`)?.focus();
  });
  section.append(form, message);
  return section;
}

function renderCommunity() {
  const ownPosts = [...communityPosts].reverse().map((post) => ({ ...post, author: "You", likes: 0, whenText: cookedDateText(post.postedAt) }));
  document.getElementById("community-feed").replaceChildren(...[...ownPosts, ...dailySamplePosts()].map(communityPostCard));
}

const communityForm = document.getElementById("community-form");
const communityDish = document.getElementById("community-dish");
const communityNote = document.getElementById("community-note");
const communityMessage = document.getElementById("community-message");

const communitySuggestions = document.getElementById("community-suggestions");
const communityLinked = document.getElementById("community-linked");
const COMMUNITY_SUGGESTION_LIMIT = 6;
// The dish picked from the suggestions, until the name is typed over.
let pickedDish = null;

function showLinkedDish() {
  communityLinked.replaceChildren();
  if (pickedDish) {
    const cancel = el("button", "link-button community-unlink", "Cancel");
    cancel.type = "button";
    cancel.setAttribute("aria-label", `Cancel: don't link ${pickedDish.name}`);
    cancel.addEventListener("click", unpickDish);
    communityLinked.append(pixelIcon("bowl"), ` Recipe linked: ${pickedDish.name} (${pickedDish.where}) `, cancel);
  } else if (communityDish.value.trim()) {
    communityLinked.textContent = "No recipe linked. Pick a dish from the list to add its recipe.";
  }
}

// Under the "Or type a dish name" box: dishes whose names contain what's typed (also favorites
// and our cookbook, which the picker above doesn't list).
function renderDishSuggestions() {
  const typed = communityDish.value.trim().toLowerCase();
  const matches = typed
    ? shareableDishes()
        .filter((dish) => dish.name.toLowerCase().includes(typed) && dish.name !== pickedDish?.name)
        .slice(0, COMMUNITY_SUGGESTION_LIMIT)
    : [];
  communitySuggestions.replaceChildren(
    ...matches.map((dish) => {
      const item = el("li");
      const button = el("button", "community-suggestion");
      button.type = "button";
      button.append(el("span", "community-suggestion-name", dish.name), el("span", "community-suggestion-where", dish.where));
      button.addEventListener("click", () => pickDish(dish));
      item.append(button);
      return item;
    }),
  );
}

function pickDish(dish) {
  pickedDish = dish;
  communityDish.value = dish.name;
  communitySuggestions.replaceChildren();
  showLinkedDish();
  renderDishPicker();
}

// Takes the picked dish back out, emptying the name it filled in (Shuchen asked for a way to cancel).
function unpickDish() {
  pickedDish = null;
  communityDish.value = "";
  showLinkedDish();
  renderDishPicker();
}

// One tappable dish in the picker; the chosen one is highlighted.
function pickButton(dish, meta) {
  const button = el("button", "community-pick");
  button.type = "button";
  const chosen = pickedDish?.name === dish.name;
  button.setAttribute("aria-pressed", String(chosen));
  button.append(el("span", "community-suggestion-name", dish.name), el("span", "community-suggestion-where", chosen ? "✓ Picked (tap to undo)" : meta));
  // Tapping the picked dish again un-picks it.
  button.addEventListener("click", () => (chosen ? unpickDish() : pickDish(dish)));
  return button;
}

// The two lists at the top of the share form (Shuchen's choice): dishes from History (pressed
// "I made this") and the user's own recipes.
function renderDishPicker() {
  const historyList = document.getElementById("community-pick-history");
  historyList.replaceChildren(
    ...(cookedHistory.length === 0
      ? [el("p", "profile-empty", "Nothing made yet. Press \"✓ I made this\" in a recipe.")]
      : cookedHistory.map((result) =>
          pickButton({ name: result.name, where: "Made before", ref: { type: "saved", result } }, cookedDateText(result.cookedAt)),
        )),
  );
  const mineList = document.getElementById("community-pick-mine");
  mineList.replaceChildren(
    ...(myRecipes.length === 0
      ? [el("p", "profile-empty", "No recipes of your own yet. Add one in My profile.")]
      : myRecipes.map((recipe) => pickButton({ name: recipe.name, where: "My recipe", ref: { type: "mine", id: recipe.id } }, "My recipe"))),
  );
}

communityDish.addEventListener("input", () => {
  if (pickedDish && communityDish.value.trim() !== pickedDish.name) {
    pickedDish = null;
    renderDishPicker();
  }
  renderDishSuggestions();
  showLinkedDish();
});

document.getElementById("community-share").addEventListener("click", () => {
  communityForm.hidden = !communityForm.hidden;
  if (!communityForm.hidden) {
    renderDishPicker();
  }
});

communityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const dishName = communityDish.value.trim();
  if (!dishName) {
    communityMessage.textContent = "Type the name of the dish you made.";
    return;
  }
  // A typed name that exactly matches a dish links it too, even if it wasn't picked from the list.
  const dish = pickedDish ?? shareableDishes().find((candidate) => candidate.name.toLowerCase() === dishName.toLowerCase());
  communityPosts = [
    ...communityPosts,
    { id: `mine-${Date.now()}`, dishName, recipeRef: dish?.ref ?? null, note: communityNote.value.trim(), postedAt: new Date().toISOString() },
  ];
  saveCommunityList(COMMUNITY_POSTS_KEY, communityPosts);
  communityForm.reset();
  pickedDish = null;
  communitySuggestions.replaceChildren();
  showLinkedDish();
  communityForm.hidden = true;
  communityMessage.textContent = "Posted! (Only you can see it for now.)";
  renderCommunity();
});

const communityDialog = document.getElementById("community-dialog");
document.getElementById("community-button").addEventListener("click", () => {
  communityMessage.textContent = "";
  renderCommunity();
  communityDialog.showModal();
});
document.getElementById("community-close").addEventListener("click", () => communityDialog.close());
// Clicking the dimmed page outside the panel closes it, like My profile.
communityDialog.addEventListener("click", (event) => {
  if (event.target === communityDialog) {
    communityDialog.close();
  }
});
