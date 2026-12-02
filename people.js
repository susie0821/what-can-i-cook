// 👤 People in the Community (Shuchen's idea): pressing a name or chef shows that person's
// profile, with their posts, in the Community panel. Everyone but the user is made up. Loaded
// after community.js and profile.js.

// Keyed by the name used in SAMPLE_POOL and SAMPLE_COMMENTS; skin and shirt as in profile.js.
const SAMPLE_PEOPLE = {
  Mei: { bio: "Cooking my mom's recipes far from home.", skin: "light", shirt: "yellow" },
  Jordan: { bio: "The spicier the better. Learning to handle Sichuan.", skin: "deep", shirt: "red" },
  Aiko: { bio: "Never throws away leftover rice.", skin: "light", shirt: "blue" },
  Sam: { bio: "Feeding four hungry roommates.", skin: "medium", shirt: "black" },
  Lina: { bio: "Soft, steamy, comforting food.", skin: "medium", shirt: "purple" },
  Wei: { bio: "Noodles for breakfast, lunch, and dinner.", skin: "light", shirt: "green" },
  Priya: { bio: "I put chili oil on everything.", skin: "tan", shirt: "yellow" },
  Diego: { bio: "Eggs and potatoes, every way there is.", skin: "tan", shirt: "blue" },
  Hana: { bio: "Quick dinners between labs.", skin: "light", shirt: "purple" },
  Chris: { bio: "Working my way up the chili scale.", skin: "deep", shirt: "green" },
  Yuki: { bio: "Dumpling nights with friends.", skin: "light", shirt: "red" },
  Alex: { bio: "Making vegetables my little brother will eat.", skin: "medium", shirt: "green" },
  Lin: { bio: "Slow cooking on slow Sundays.", skin: "medium", shirt: "red" },
  Maya: { bio: "A runny egg makes it better.", skin: "deep", shirt: "yellow" },
  Tom: { bio: "Simple food for sick days and rainy days.", skin: "light", shirt: "black" },
  Rui: { bio: "Baker first, cook second.", skin: "medium", shirt: "blue" },
  Kai: { bio: "Mostly here to look at the food.", skin: "tan", shirt: "purple" },
};

// The user's own key, which no sample person has.
const ME = "me";
// Whose profile the Community panel is showing; null for the feed.
let viewedPerson = null;
// Where the feed was scrolled to, for going back to it.
let feedScroll = 0;

function personDetails(person) {
  if (person === ME) {
    return { ...myProfile, name: myDisplayName() };
  }
  return { ...SAMPLE_PEOPLE[person], name: person };
}

function personChef(person, className) {
  const chef = el("img", className);
  chef.src = chefPicture(personDetails(person));
  chef.alt = "";
  return chef;
}

// Makes a button open this person's profile.
function linkToPerson(button, person) {
  button.type = "button";
  button.setAttribute("aria-label", person === ME ? "See your profile" : `See ${person}'s profile`);
  button.addEventListener("click", () => openPerson(person));
  return button;
}

function openPerson(person) {
  if (viewedPerson === null) {
    feedScroll = communityDialog.scrollTop;
  }
  viewedPerson = person;
  renderCommunity();
  communityDialog.scrollTop = 0;
  document.getElementById("person-back").focus({ preventScroll: true });
}

function closePerson() {
  viewedPerson = null;
  renderCommunity();
}

// The person's card at the top of the panel, in place of the share form.
function renderPerson() {
  const home = document.getElementById("community-home");
  const page = document.getElementById("community-person");
  home.hidden = viewedPerson !== null;
  page.hidden = viewedPerson === null;
  if (viewedPerson === null) {
    page.replaceChildren();
    return;
  }
  // The share form is out of sight now, so its camera goes off.
  stopPostCamera();
  const isMe = viewedPerson === ME;
  const { name, bio } = personDetails(viewedPerson);

  const back = el("button", "link-button", "← Back to Community");
  back.type = "button";
  back.id = "person-back";
  back.addEventListener("click", () => {
    closePerson();
    communityDialog.scrollTop = feedScroll;
  });

  const summary = el("div", "profile-summary person-summary");
  const about = el("div", "profile-about");
  about.append(el("p", "profile-name", name));
  if (bio) {
    about.append(el("p", "profile-bio", bio));
  }
  if (isMe) {
    const edit = el("button", "link-button");
    edit.type = "button";
    edit.append(pixelIcon("pencil"), " Edit profile");
    edit.addEventListener("click", () => {
      communityDialog.close();
      document.getElementById("profile-button").click();
      profileEditButton.click();
    });
    about.append(edit);
  } else {
    about.append(el("p", "person-sample", "Sample person, made up for this preview"));
  }
  summary.append(personChef(viewedPerson, "profile-chef"), about);

  const posts = postsBy(viewedPerson);
  page.replaceChildren(back, summary, el("h3", "person-posts", `Posts (${posts.length})`));
  if (posts.length === 0) {
    page.append(el("p", "profile-empty", isMe ? "You haven't shared a dish yet." : `${name} hasn't shared a dish yet.`));
  }
}

// Newest first. Every sample post shows up in the daily feed at least once in this many days.
const SAMPLE_CYCLE_DAYS = Math.ceil(SAMPLE_POOL.length / SAMPLE_POSTS_PER_DAY);

function postsBy(person) {
  if (person === ME) {
    return ownCommunityPosts();
  }
  const today = localDayNumber(new Date());
  const posts = [];
  for (let daysAgo = 0; daysAgo < SAMPLE_CYCLE_DAYS; daysAgo++) {
    posts.push(...samplePostsOn(today - daysAgo, daysAgo).filter((post) => post.author === person));
  }
  // The same dish can come round twice within the cycle; show its latest time.
  return posts.filter((post, index) => posts.findIndex((other) => other.recipeId === post.recipeId) === index);
}
