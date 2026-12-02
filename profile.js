// ✏️ Edit profile (Shuchen's idea): a name, a line about you, and the chef's skin and shirt,
// saved in this browser. The chef on the My profile button changes with it, and the user's own
// Community posts and comments show the name. Loaded after pixel-rain.js, which draws the chef.

const PROFILE_KEY = "what-can-i-cook-profile";
const PROFILE_NAME_MAX = 30;
const PROFILE_BIO_MAX = 120;

// Pixel colors that change in PROFILE_ICON: S skin, M smile, R cheeks; A shirt. The first of each
// is the original chef.
const CHEF_SKINS = {
  light: { label: "Light", colors: { S: "#f2c7a5", M: "#b8735a", R: "#e8907a" } },
  medium: { label: "Medium", colors: { S: "#dba678", M: "#9c5640", R: "#cf7a5f" } },
  tan: { label: "Tan", colors: { S: "#b57a4c", M: "#7c402c", R: "#a85f45" } },
  deep: { label: "Deep", colors: { S: "#7d4f33", M: "#4d261a", R: "#8f4a3a" } },
};
const CHEF_SHIRTS = {
  red: { label: "Red", colors: { A: "#8a2d1f" } },
  green: { label: "Green", colors: { A: "#3d6b47" } },
  blue: { label: "Blue", colors: { A: "#2f5d8a" } },
  purple: { label: "Purple", colors: { A: "#6a4a86" } },
  yellow: { label: "Yellow", colors: { A: "#d9a032" } },
  black: { label: "Black", colors: { A: "#33343c" } },
};

let myProfile = loadMyProfile();

function loadMyProfile() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
  } catch {
    // Storage blocked or unreadable: start with an empty profile.
  }
  const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  return {
    name: text(saved?.name, PROFILE_NAME_MAX),
    bio: text(saved?.bio, PROFILE_BIO_MAX),
    skin: Object.hasOwn(CHEF_SKINS, saved?.skin) ? saved.skin : "light",
    shirt: Object.hasOwn(CHEF_SHIRTS, saved?.shirt) ? saved.shirt : "red",
  };
}

// Returns false if the browser's storage is full or blocked.
function saveMyProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    return false;
  }
  myProfile = profile;
  return true;
}

function chefColors({ skin, shirt }) {
  return { ...PROFILE_ICON.colors, ...CHEF_SKINS[skin].colors, ...CHEF_SHIRTS[shirt].colors };
}

function chefPicture(profile) {
  return spriteImage(PROFILE_ICON.rows, chefColors(profile));
}

// How the user's own Community posts and comments are signed.
function myDisplayName() {
  return myProfile.name ? `${myProfile.name} (you)` : "You";
}

const profileForm = document.getElementById("profile-form");
const profileNameInput = document.getElementById("profile-name-input");
const profileBioInput = document.getElementById("profile-bio-input");
const profileMessage = document.getElementById("profile-message");
const profileSummary = document.getElementById("profile-summary");
const profileEditButton = document.getElementById("profile-edit");
profileNameInput.maxLength = PROFILE_NAME_MAX;
profileBioInput.maxLength = PROFILE_BIO_MAX;

function showMyProfile() {
  dressProfileChef(chefColors(myProfile));
  document.getElementById("profile-chef").src = chefPicture(myProfile);
  document.getElementById("profile-name").textContent = myProfile.name || "Your name";
  document.getElementById("profile-bio").textContent = myProfile.bio || "Add a line about yourself.";
  profileSummary.classList.toggle("profile-unnamed", !myProfile.name);
}

// One row of color choices (radio buttons that look like colored squares).
function fillSwatches(containerId, group, options, colorKey) {
  document.getElementById(containerId).replaceChildren(
    ...Object.entries(options).map(([id, { label, colors }]) => {
      const swatch = el("label", "profile-swatch");
      swatch.title = label;
      const input = el("input");
      input.type = "radio";
      input.name = group;
      input.value = id;
      input.setAttribute("aria-label", label);
      const square = el("span", "profile-swatch-color");
      square.style.background = colors[colorKey];
      swatch.append(input, square);
      return swatch;
    }),
  );
}

// What's in the form now, saved or not.
function profileFromForm() {
  return {
    name: profileNameInput.value.trim(),
    bio: profileBioInput.value.trim(),
    skin: profileForm.elements["profile-skin"].value,
    shirt: profileForm.elements["profile-shirt"].value,
  };
}

function showProfilePreview() {
  document.getElementById("profile-preview").src = chefPicture(profileFromForm());
}

function closeProfileForm() {
  profileForm.hidden = true;
  profileSummary.hidden = false;
  profileMessage.textContent = "";
}

fillSwatches("profile-skins", "profile-skin", CHEF_SKINS, "S");
fillSwatches("profile-shirts", "profile-shirt", CHEF_SHIRTS, "A");
profileEditButton.prepend(pixelIcon("pencil"), " ");

profileEditButton.addEventListener("click", () => {
  profileNameInput.value = myProfile.name;
  profileBioInput.value = myProfile.bio;
  profileForm.elements["profile-skin"].value = myProfile.skin;
  profileForm.elements["profile-shirt"].value = myProfile.shirt;
  profileMessage.textContent = "";
  showProfilePreview();
  profileSummary.hidden = true;
  profileForm.hidden = false;
  profileNameInput.focus();
});

profileForm.addEventListener("change", showProfilePreview);

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const saved = saveMyProfile(profileFromForm());
  profileMessage.classList.toggle("profile-saved", saved);
  if (!saved) {
    profileMessage.textContent = "Couldn't save: this browser's storage is full or blocked.";
    return;
  }
  showMyProfile();
  closeProfileForm();
  profileMessage.textContent = "Profile saved.";
  profileEditButton.focus();
});

document.getElementById("profile-cancel").addEventListener("click", () => {
  closeProfileForm();
  profileEditButton.focus();
});

// Unsaved changes are dropped when the panel closes.
profileDialog.addEventListener("close", closeProfileForm);

showMyProfile();
