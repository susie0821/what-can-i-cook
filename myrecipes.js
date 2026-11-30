// ✍️ My recipes: dishes the user adds themselves (family recipes, their own ideas), saved in
// this browser. They join searches by ingredient and by name like any other dish, and are
// listed in My profile with Delete. Loaded before app.js; its functions run later.

const MY_RECIPES_KEY = "what-can-i-cook-my-recipes";
// Photos are shrunk to this width (and saved as JPEG) so several fit in the browser's storage.
const MY_PHOTO_MAX_WIDTH = 640;
const MY_PHOTO_QUALITY = 0.75;
const MY_RECIPE_MEALS = ["breakfast", "lunch", "dinner"];

let myRecipes = loadMyRecipes();

function loadMyRecipes() {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_RECIPES_KEY));
    return Array.isArray(saved) ? saved.filter((recipe) => typeof recipe?.name === "string" && Array.isArray(recipe.steps)) : [];
  } catch {
    return [];
  }
}

// Returns false if the browser's storage is full (or blocked).
function saveMyRecipes(list) {
  try {
    localStorage.setItem(MY_RECIPES_KEY, JSON.stringify(list));
    myRecipes = list;
    return true;
  } catch {
    return false;
  }
}

// "2 eggs" -> { amount: "2", name: "eggs" }; "1 cup cooked rice" -> { amount: "1 cup", name: "cooked rice" };
// a line without a number at the start ("a pinch of salt") is kept whole as the name.
const MY_AMOUNT_PATTERN =
  /^\s*((?:\d+\s+)?(?:\d+\/\d+|[½¼¾⅓⅔]|\d+(?:\.\d+)?)(?:\s*[-–]\s*\d+(?:\.\d+)?)?\s*(?:cups?|tbsp|tablespoons?|tsp|teaspoons?|g|grams?|kg|ml|l|litres?|liters?|lbs?|pounds?|oz|ounces?|cloves?|slices?|pieces?|stalks?|cans?|bunch(?:es)?|handfuls?|pinch(?:es)?)?\.?)\s+(.+)$/i;

function parseMyIngredient(line) {
  const match = MY_AMOUNT_PATTERN.exec(line);
  return match ? { amount: match[1].trim(), name: match[2].trim() } : { amount: "", name: line.trim() };
}

function linesOf(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "");
}

// The shared result shape, with have/missing worked out for today's ingredients.
function myRecipeToResult(recipe) {
  const items = recipe.ingredients.map(({ name, amount }) => {
    const owner = userIngredients.find((ingredient) => mentions(name, ingredient.phrases));
    let status = "missing";
    if (owner) {
      status = "have";
    } else if (isDummyStaple(name)) {
      status = "staple";
    }
    return { name, amount, status, ownerLabel: owner ? owner.label : null };
  });
  const minutes = recipe.minutes || null;
  return {
    source: "mine",
    id: recipe.id,
    name: recipe.name,
    meals: MY_RECIPE_MEALS,
    area: "",
    servings: recipe.servings,
    calories: null,
    cuisine: minutes ? `My recipe · ${minutes} min` : "My recipe",
    image: recipe.photo || null,
    about: recipe.about || "One of your own recipes.",
    items,
    steps: recipe.steps,
    beginner: false,
    minutes,
    matchedLabels: [...new Set(items.filter((item) => item.ownerLabel).map((item) => item.ownerLabel))],
    missingLabels: items.filter((item) => item.status === "missing").map((item) => item.name.toLowerCase()),
  };
}

// My recipes that use at least one of today's ingredients.
function myRecipesForIngredients() {
  return myRecipes.map(myRecipeToResult).filter((result) => result.matchedLabels.length > 0);
}

function myRecipesByName(query) {
  return searchRecipesByName(myRecipes, query).map(myRecipeToResult);
}

// Shrinks a photo file to a small JPEG data URL, or null if it can't be read as an image.
function shrinkPhoto(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, MY_PHOTO_MAX_WIDTH / image.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", MY_PHOTO_QUALITY));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    image.src = url;
  });
}

const myRecipeDialog = document.getElementById("my-recipe-dialog");
const myRecipeForm = document.getElementById("my-recipe-form");
const myRecipeMessage = document.getElementById("my-recipe-message");
const myRecipePhoto = document.getElementById("my-recipe-photo");
const myRecipePreview = document.getElementById("my-recipe-preview");
const myRecipeList = document.getElementById("my-recipes");

function myRecipeField(id) {
  return document.getElementById(id);
}

function renderMyRecipes() {
  myRecipeList.replaceChildren(
    ...(myRecipes.length === 0
      ? [el("p", "profile-empty", "No recipes of your own yet. Press \"+ Add a recipe\" to write one down.")]
      : myRecipes.map((recipe) => {
          const row = el("div", "my-recipe-row-item");
          const open = profileItem(myRecipeToResult(recipe), recipe.minutes ? `${recipe.minutes} min` : "");
          const remove = el("button", "my-recipe-delete");
          remove.append(pixelIcon("trash"));
          remove.type = "button";
          remove.title = "Delete this recipe";
          remove.setAttribute("aria-label", `Delete ${recipe.name}`);
          remove.addEventListener("click", () => {
            if (!window.confirm(`Delete "${recipe.name}"? This can't be undone.`)) {
              return;
            }
            saveMyRecipes(myRecipes.filter((other) => other.id !== recipe.id));
            renderMyRecipes();
            render();
          });
          const edit = el("button", "my-recipe-edit");
          edit.append(pixelIcon("pencil"));
          edit.type = "button";
          edit.title = "Edit this recipe";
          edit.setAttribute("aria-label", `Edit ${recipe.name}`);
          edit.addEventListener("click", () => openMyRecipeForm(recipe));
          row.append(open, edit, remove);
          return row;
        })),
  );
}

// The recipe being edited (null when adding a new one), and the photo it keeps unless the
// person chooses a new one or presses "Remove photo".
let editingRecipe = null;
let keptPhoto = null;
const myRecipeRemovePhoto = document.getElementById("my-recipe-remove-photo");

function showPhotoPreview(src) {
  myRecipePreview.hidden = !src;
  if (src) {
    myRecipePreview.src = src;
  } else {
    myRecipePreview.removeAttribute("src");
  }
  myRecipeRemovePhoto.hidden = !src;
}

// Opens the form empty to add a recipe, or filled in to edit one.
function openMyRecipeForm(recipe = null) {
  myRecipeForm.reset();
  myRecipeMessage.textContent = "";
  editingRecipe = recipe;
  keptPhoto = recipe ? recipe.photo || null : null;
  document.getElementById("my-recipe-title").textContent = recipe ? "Edit your recipe" : "Add your own recipe";
  document.getElementById("my-recipe-save").textContent = recipe ? "Save changes" : "Save recipe";
  if (recipe) {
    myRecipeField("my-recipe-name").value = recipe.name;
    myRecipeField("my-recipe-ingredients").value = recipe.ingredients.map(({ amount, name }) => `${amount} ${name}`.trim()).join("\n");
    myRecipeField("my-recipe-steps").value = recipe.steps.join("\n");
    myRecipeField("my-recipe-servings").value = recipe.servings;
    myRecipeField("my-recipe-minutes").value = recipe.minutes || "";
    myRecipeField("my-recipe-about").value = recipe.about || "";
  }
  showPhotoPreview(keptPhoto);
  myRecipeDialog.showModal();
  myRecipeField("my-recipe-name").focus();
}

document.getElementById("my-recipe-add").addEventListener("click", () => openMyRecipeForm());

document.getElementById("my-recipe-cancel").addEventListener("click", () => myRecipeDialog.close());

myRecipePhoto.addEventListener("change", () => {
  const file = myRecipePhoto.files[0];
  if (file && file.type.startsWith("image/")) {
    showPhotoPreview(URL.createObjectURL(file));
  }
});

myRecipeRemovePhoto.addEventListener("click", () => {
  keptPhoto = null;
  myRecipePhoto.value = "";
  showPhotoPreview(null);
});

myRecipeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = myRecipeField("my-recipe-name").value.trim();
  const ingredients = linesOf(myRecipeField("my-recipe-ingredients").value).map(parseMyIngredient);
  const steps = linesOf(myRecipeField("my-recipe-steps").value);
  const missing = [name === "" && "a name", ingredients.length === 0 && "at least one ingredient", steps.length === 0 && "at least one step"].filter(Boolean);
  if (missing.length > 0) {
    myRecipeMessage.textContent = `Please add ${missing.join(", ")}.`;
    return;
  }
  const servings = Math.min(20, Math.max(1, Math.round(Number(myRecipeField("my-recipe-servings").value) || 1)));
  const minutesTyped = Math.round(Number(myRecipeField("my-recipe-minutes").value));
  const file = myRecipePhoto.files[0];
  let photo = keptPhoto;
  if (file) {
    if (!file.type.startsWith("image/")) {
      myRecipeMessage.textContent = "That file isn't a photo. Choose an image, or leave the photo out.";
      return;
    }
    myRecipeMessage.textContent = "Saving your photo…";
    photo = await shrinkPhoto(file);
  }
  const recipe = {
    // An edited recipe keeps its id, so links to it keep working.
    id: editingRecipe ? editingRecipe.id : `mine-${Date.now()}`,
    name,
    ingredients,
    steps,
    servings,
    minutes: minutesTyped > 0 ? minutesTyped : null,
    about: myRecipeField("my-recipe-about").value.trim(),
    photo,
  };
  const updated = editingRecipe
    ? myRecipes.map((other) => (other.id === editingRecipe.id ? recipe : other))
    : [...myRecipes, recipe];
  if (!saveMyRecipes(updated)) {
    myRecipeMessage.textContent = photo
      ? "There's no room left in this browser for the photo. Try saving without it."
      : "This browser won't let the app save recipes (private window or full storage).";
    return;
  }
  myRecipeDialog.close();
  renderMyRecipes();
  // So the new recipe shows up in the dishes on screen right away.
  render();
});
