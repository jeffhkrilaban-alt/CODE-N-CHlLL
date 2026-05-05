const KEYS = {
  users: "sideHustleFinderUsers",
  currentUserId: "sideHustleFinderCurrentUserId",
  customHustles: "sideHustleFinderCustomHustles",
  appliedByUser: "sideHustleFinderAppliedByUser",
  applicationsByHustle: "sideHustleFinderApplicationsByHustle"
};

const DEFAULT_HUSTLES = [
  { id: "default-1", title: "Social Media Assistant", category: "online", skills: "Basic Canva, communication", earnings: "PHP 2,000 - 6,000/month", description: "Help small businesses create posts and reply to messages.", postedBy: "System", ownerId: null },
  { id: "default-2", title: "Online Tutor", category: "online", skills: "Subject knowledge, patience", earnings: "PHP 150 - 350/hour", description: "Teach younger students in math, English, or science.", postedBy: "System", ownerId: null },
  { id: "default-3", title: "Weekend Food Stall Helper", category: "offline", skills: "Customer service, time management", earnings: "PHP 400 - 700/day", description: "Assist in selling snacks or drinks during busy days.", postedBy: "System", ownerId: null },
  { id: "default-4", title: "Photography Editing", category: "creative", skills: "Lightroom or mobile editing apps", earnings: "PHP 300 - 1,500/project", description: "Edit photos for school events and social media clients.", postedBy: "System", ownerId: null },
  { id: "default-5", title: "Basic Website Builder", category: "tech", skills: "HTML, CSS, JavaScript", earnings: "PHP 2,000 - 8,000/project", description: "Create simple portfolio or business pages for local clients.", postedBy: "System", ownerId: null },
  { id: "default-6", title: "Handmade Product Seller", category: "offline", skills: "Creativity, selling skills", earnings: "Depends on product sales", description: "Sell handmade items through campus events and online pages.", postedBy: "System", ownerId: null }
];

const page = window.location.pathname.split("/").pop() || "index.html";
if (page === "auth.html") {
  setupAuthPage();
} else if (!getCurrentUser()) {
  window.location.href = "auth.html";
} else {
  setupProtectedPages();
}

function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers() {
  return read(KEYS.users, []);
}

function getCurrentUser() {
  const currentUserId = localStorage.getItem(KEYS.currentUserId) || "";
  return getUsers().find((user) => user.id === currentUserId) || null;
}

function setupAuthPage() {
  const registerForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");
  if (!registerForm || !loginForm) return;

  if (getCurrentUser()) {
    window.location.href = "index.html";
    return;
  }

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const users = getUsers();
    const name = document.getElementById("registerName").value.trim();
    const contact = document.getElementById("registerContact").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;

    if (users.some((user) => user.contact.toLowerCase() === contact)) {
      alert("Account already exists for that contact.");
      return;
    }

    const newUser = { id: `user-${Date.now()}`, name, contact, password };
    users.push(newUser);
    write(KEYS.users, users);
    localStorage.setItem(KEYS.currentUserId, newUser.id);
    registerForm.reset();
    window.location.href = "index.html";
  });

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const contact = document.getElementById("loginContact").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = getUsers().find((u) => u.contact.toLowerCase() === contact && u.password === password);
    if (!user) {
      alert("Invalid contact or password.");
      return;
    }
    localStorage.setItem(KEYS.currentUserId, user.id);
    loginForm.reset();
    window.location.href = "index.html";
  });
}

function setupProtectedPages() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem(KEYS.currentUserId);
      window.location.href = "auth.html";
    });
  }

  const browseList = document.getElementById("myHustlesList");
  if (browseList) {
    setupBrowsePage();
  } else {
    setupHomePreview();
  }
}

function setupHomePreview() {
  const hustleList = document.getElementById("hustleList");
  if (!hustleList) return;
  const custom = read(KEYS.customHustles, []);
  const all = [...DEFAULT_HUSTLES, ...custom];
  hustleList.innerHTML = "";
  all.slice(0, 3).forEach((hustle) => {
    const card = document.createElement("article");
    card.className = "hustle-card";
    card.innerHTML = `
      <h3>${hustle.title}</h3>
      <p class="meta"><strong>Category:</strong> ${hustle.category}</p>
      <p>${hustle.description}</p>
      <p class="earnings">${hustle.earnings}</p>
    `;
    hustleList.appendChild(card);
  });
}

function setupBrowsePage() {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const users = getUsers();
  const customHustles = read(KEYS.customHustles, []);
  const hustles = [...DEFAULT_HUSTLES, ...customHustles];
  const appliedByUser = read(KEYS.appliedByUser, {});
  const applicationsByHustle = read(KEYS.applicationsByHustle, {});

  const els = {
    authStatus: document.getElementById("authStatus"),
    switcher: document.getElementById("accountSwitcher"),
    switchBtn: document.getElementById("switchAccountBtn"),
    addForm: document.getElementById("addHustleForm"),
    title: document.getElementById("hustleTitle"),
    category: document.getElementById("hustleCategory"),
    skills: document.getElementById("hustleSkills"),
    earnings: document.getElementById("hustleEarnings"),
    description: document.getElementById("hustleDescription"),
    search: document.getElementById("searchInput"),
    filter: document.getElementById("categoryFilter"),
    available: document.getElementById("hustleList"),
    mine: document.getElementById("myHustlesList"),
    applications: document.getElementById("myApplicationsList")
  };

  els.authStatus.textContent = `Logged in as ${currentUser.name} (${currentUser.contact})`;
  setupAccountSwitcher(users, currentUser.id, els.switcher, els.switchBtn);
  setupAddForm();
  setupFiltering();
  [els.available, els.mine, els.applications].forEach((list) => list.addEventListener("click", handleCardClick));
  render();

  function setupAccountSwitcher(allUsers, activeId, switcher, switchBtn) {
    if (!switcher || !switchBtn) return;
    switcher.innerHTML = "";
    allUsers.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.id;
      option.textContent = `${user.name} (${user.contact})`;
      option.selected = user.id === activeId;
      switcher.appendChild(option);
    });
    switchBtn.addEventListener("click", () => {
      if (!switcher.value || switcher.value === activeId) return;
      localStorage.setItem(KEYS.currentUserId, switcher.value);
      window.location.reload();
    });
  }

  function setupAddForm() {
    els.addForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const hustle = {
        id: `hustle-${Date.now()}`,
        title: els.title.value.trim(),
        category: els.category.value,
        skills: els.skills.value.trim(),
        earnings: els.earnings.value.trim(),
        description: els.description.value.trim(),
        postedBy: currentUser.name,
        ownerId: currentUser.id,
        isCustom: true
      };
      customHustles.push(hustle);
      hustles.push(hustle);
      write(KEYS.customHustles, customHustles);
      els.addForm.reset();
      render();
    });
  }

  function setupFiltering() {
    els.search.addEventListener("input", render);
    els.filter.addEventListener("change", render);
  }

  function handleCardClick(event) {
    const applyBtn = event.target.closest(".apply-btn");
    const deleteBtn = event.target.closest(".delete-hustle-btn");
    if (!applyBtn && !deleteBtn) return;

    const id = (applyBtn || deleteBtn).dataset.id;
    const hustle = hustles.find((h) => h.id === id);
    if (!hustle) return;

    if (deleteBtn) {
      if (hustle.ownerId !== currentUser.id) return;
      if (!window.confirm(`Delete "${hustle.title}"?`)) return;
      removeHustle(id);
      render();
      return;
    }

    if (hustle.ownerId === currentUser.id) {
      alert("You cannot apply to your own side hustle.");
      return;
    }
    toggleApply(hustle);
    render();
  }

  function removeHustle(hustleId) {
    const customIndex = customHustles.findIndex((h) => h.id === hustleId);
    if (customIndex >= 0) customHustles.splice(customIndex, 1);
    const allIndex = hustles.findIndex((h) => h.id === hustleId);
    if (allIndex >= 0) hustles.splice(allIndex, 1);

    delete applicationsByHustle[hustleId];
    Object.keys(appliedByUser).forEach((userId) => {
      appliedByUser[userId] = (appliedByUser[userId] || []).filter((id) => id !== hustleId);
    });
    write(KEYS.customHustles, customHustles);
    write(KEYS.appliedByUser, appliedByUser);
    write(KEYS.applicationsByHustle, applicationsByHustle);
  }

  function toggleApply(hustle) {
    const userApplied = appliedByUser[currentUser.id] || [];
    const alreadyApplied = userApplied.includes(hustle.id);
    if (!applicationsByHustle[hustle.id]) applicationsByHustle[hustle.id] = [];

    if (alreadyApplied) {
      appliedByUser[currentUser.id] = userApplied.filter((id) => id !== hustle.id);
      applicationsByHustle[hustle.id] = applicationsByHustle[hustle.id].filter((app) => app.userId !== currentUser.id);
    } else {
      appliedByUser[currentUser.id] = [...userApplied, hustle.id];
      applicationsByHustle[hustle.id].push({ userId: currentUser.id, name: currentUser.name, contact: currentUser.contact });
    }
    write(KEYS.appliedByUser, appliedByUser);
    write(KEYS.applicationsByHustle, applicationsByHustle);
  }

  function render() {
    const keyword = els.search.value.toLowerCase().trim();
    const category = els.filter.value;
    const myAppliedIds = new Set(appliedByUser[currentUser.id] || []);

    const filtered = hustles.filter((h) => {
      const matchesKeyword = h.title.toLowerCase().includes(keyword) || h.description.toLowerCase().includes(keyword) || h.skills.toLowerCase().includes(keyword);
      const matchesCategory = category === "all" || h.category === category;
      return matchesKeyword && matchesCategory;
    });

    const available = filtered.filter((h) => h.ownerId !== currentUser.id);
    const mine = filtered.filter((h) => h.ownerId === currentUser.id);
    const myApplications = filtered.filter((h) => h.ownerId !== currentUser.id && myAppliedIds.has(h.id));

    renderList(els.available, available, "available", myAppliedIds);
    renderList(els.mine, mine, "mine", myAppliedIds);
    renderList(els.applications, myApplications, "applications", myAppliedIds);
  }

  function renderList(container, list, type, myAppliedIds) {
    container.innerHTML = "";
    if (list.length === 0) {
      const emptyMap = {
        available: "No side hustles found.",
        mine: "You have no side hustles yet.",
        applications: "You have not applied to any side hustle yet."
      };
      container.innerHTML = `<p>${emptyMap[type]}</p>`;
      return;
    }

    list.forEach((hustle) => {
      const card = document.createElement("article");
      card.className = "hustle-card";
      card.innerHTML = `
        <h3>${hustle.title}</h3>
        <p class="meta"><strong>Category:</strong> ${hustle.category}</p>
        <p class="meta"><strong>Posted by:</strong> ${hustle.postedBy || "System"}</p>
        <p class="meta"><strong>Skills:</strong> ${hustle.skills}</p>
        <p>${hustle.description}</p>
        <p class="earnings">${hustle.earnings}</p>
      `;

      if (type === "mine") {
        card.innerHTML += `<button class="apply-btn danger-btn delete-hustle-btn" data-id="${hustle.id}">Delete Hustle</button>`;
        appendApplicants(card, hustle.id);
      } else {
        const applied = myAppliedIds.has(hustle.id);
        card.innerHTML += `<button class="apply-btn ${applied ? "applied" : ""}" data-id="${hustle.id}">${applied ? "Remove Application" : "Apply"}</button>`;
      }
      container.appendChild(card);
    });
  }

  function appendApplicants(card, hustleId) {
    const applicants = applicationsByHustle[hustleId] || [];
    const box = document.createElement("div");
    box.className = "applicants-box";
    box.innerHTML = "<h4>Applicants for your post</h4>";

    if (applicants.length === 0) {
      box.innerHTML += "<p class='meta'>No applicants yet.</p>";
      card.appendChild(box);
      return;
    }

    const list = applicants.map((app) => `<li class="applicant-item"><p><strong>Name:</strong> ${app.name}</p><p><strong>Contact:</strong> ${app.contact}</p></li>`).join("");
    box.innerHTML += `<ul class="applicants-list">${list}</ul>`;
    card.appendChild(box);
  }
}

