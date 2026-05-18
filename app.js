const filters = {
  areas: new Set(),
  budgets: new Set(),
  cuisines: new Set(),
  scenes: new Set()
};

const filterConfig = {
  areas: {
    elementId: "areaChips",
    values: ["UniMelb 周边", "Carlton", "CBD", "Melbourne Central", "Chinatown", "North Melbourne", "Southbank", "Box Hill", "Glen Waverley", "Clayton", "Richmond", "Footscray", "Brunswick", "Burwood", "Springvale"]
  },
  budgets: {
    elementId: "budgetChips",
    values: ["省钱", "正常吃", "小聚餐", "想吃好一点"]
  },
  cuisines: {
    elementId: "cuisineChips",
    values: ["中餐", "川菜", "港式", "韩餐", "日料", "泰餐", "越南粉", "brunch", "拉面", "乌冬", "麻辣烫", "火锅", "烧烤", "炸鸡", "米饭", "面", "饺子", "点心", "甜品", "咖啡", "想吃辣"]
  },
  scenes: {
    elementId: "sceneChips",
    values: ["一个人", "朋友聚餐", "约会", "下课快吃", "深夜", "想拍照", "想吃饱", "想吃肉"]
  }
};

const areaAliases = {
  "UniMelb 周边": ["Carlton", "North Melbourne"],
  "Melbourne Central": ["CBD"],
  "Chinatown": ["CBD"]
};

let lastResultId = null;

function createChip(groupName, value) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.textContent = value;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    if (filters[groupName].has(value)) {
      filters[groupName].delete(value);
      button.setAttribute("aria-pressed", "false");
    } else {
      filters[groupName].add(value);
      button.setAttribute("aria-pressed", "true");
    }
    updateMatchCount();
  });
  return button;
}

function renderFilters() {
  Object.entries(filterConfig).forEach(([groupName, config]) => {
    const container = document.getElementById(config.elementId);
    config.values.forEach((value) => {
      container.appendChild(createChip(groupName, value));
    });
  });
}

function areaMatches(restaurant) {
  if (filters.areas.size === 0) return true;
  return [...filters.areas].some((selectedArea) => {
    const aliases = areaAliases[selectedArea] || [selectedArea];
    return aliases.includes(restaurant.area);
  });
}

function listMatches(selectedSet, restaurantValues) {
  if (selectedSet.size === 0) return true;
  return [...selectedSet].some((value) => restaurantValues.includes(value));
}

function getMatches() {
  return restaurants.filter((restaurant) => {
    return (
      areaMatches(restaurant) &&
      listMatches(filters.budgets, [restaurant.budget]) &&
      listMatches(filters.cuisines, restaurant.cuisines) &&
      listMatches(filters.scenes, restaurant.scenes)
    );
  });
}

function updateMatchCount() {
  const count = getMatches().length;
  const text = count > 0 ? `当前匹配 ${count} 家` : "没有匹配，少选几个条件试试";
  document.getElementById("matchCount").textContent = text;
}

function drawRestaurant() {
  const matches = getMatches();
  if (matches.length === 0) {
    renderNoMatch();
    return;
  }

  const pool = matches.length > 1 ? matches.filter((item) => item.id !== lastResultId) : matches;
  const index = Math.floor(Math.random() * pool.length);
  const restaurant = pool[index];
  lastResultId = restaurant.id;
  renderResult(restaurant, matches.length);
}

function renderNoMatch() {
  const panel = document.getElementById("resultPanel");
  panel.innerHTML = `
    <div class="empty-state">
      <p class="eyebrow">NO MATCH</p>
      <h2>这组条件太严格了</h2>
      <p>可以少选一个菜系或场景。第一版数据库还小，后面餐厅变多后匹配会更稳。</p>
    </div>
  `;
}

function renderResult(restaurant, matchTotal) {
  const panel = document.getElementById("resultPanel");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.mapsQuery)}`;
  const confidence = restaurant.confidence || restaurant.status || "待确认";
  const confidenceClass = confidence === "已确认" || confidence === "公开资料确认" ? "verified" : "pending";
  const address = restaurant.address || "地址待补充";
  const sourceCount = restaurant.sourceUrls?.length || 0;
  const sourceLabel = sourceCount > 0 ? `${sourceCount} 个来源` : "来源待补充";
  panel.innerHTML = `
    <article class="result-card">
      <div>
        <p class="eyebrow">TODAY'S PICK</p>
        <h2 class="result-name">${restaurant.name}</h2>
        <div class="result-meta">
          <span class="pill">${restaurant.area}</span>
          <span class="pill">${restaurant.near || "墨尔本"}</span>
          <span class="pill">${restaurant.budget}</span>
          <span class="pill">${restaurant.price}</span>
          <span class="pill ${confidenceClass}">${confidence}</span>
        </div>
        <p class="address-line">${address} · ${sourceLabel}</p>
        <p class="reason">${restaurant.note}</p>
        <div class="tag-line">${restaurant.cuisines.map((tag) => `<span class="mini-tag">${tag}</span>`).join("")}</div>
        <div class="result-actions">
          <a class="map-link" href="${mapsUrl}" target="_blank" rel="noreferrer">打开 Google Maps</a>
          <button class="result-button" id="againBtn" type="button">再抽一次</button>
          <button class="result-button" id="copyBtn" type="button">复制给朋友</button>
        </div>
      </div>
      <div class="score-tile">
        <strong>${restaurant.studentFit}</strong>
        <span>学生适配度</span>
      </div>
    </article>
  `;
  document.getElementById("againBtn").addEventListener("click", drawRestaurant);
  document.getElementById("copyBtn").addEventListener("click", () => copyResult(restaurant, matchTotal, mapsUrl));
}

async function copyResult(restaurant, matchTotal, mapsUrl) {
  const address = restaurant.address || "地址待补充";
  const text = `今天抽到：${restaurant.name}\n地区：${restaurant.area}\n地址：${address}\n预算：${restaurant.price}\n理由：${restaurant.note}\n从 ${matchTotal} 家匹配餐厅里抽出\n${mapsUrl}`;
  try {
    await navigator.clipboard.writeText(text);
    document.getElementById("copyBtn").textContent = "已复制";
  } catch (error) {
    document.getElementById("copyBtn").textContent = "复制失败";
  }
}

function renderLibrary() {
  const list = document.getElementById("restaurantList");
  document.getElementById("libraryCount").textContent = `${restaurants.length} 家`;
  list.innerHTML = restaurants.map((restaurant) => `
    <article class="restaurant-item">
      <h3>${restaurant.name}</h3>
      <p>${restaurant.area} · ${restaurant.near || "墨尔本"} · ${restaurant.price}<br>${restaurant.note}</p>
      <div class="tag-line">
        <span class="mini-tag">${restaurant.budget}</span>
        <span class="mini-tag">${restaurant.confidence || restaurant.status || "待确认"}</span>
        <span class="mini-tag">${restaurant.needVerify ? "需核验" : "可先用"}</span>
        ${restaurant.scenes.slice(0, 2).map((tag) => `<span class="mini-tag">${tag}</span>`).join("")}
      </div>
    </article>
  `).join("");
}

function resetFilters() {
  Object.values(filters).forEach((set) => set.clear());
  document.querySelectorAll(".chip").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
  updateMatchCount();
}

renderFilters();
renderLibrary();
updateMatchCount();

document.getElementById("drawBtn").addEventListener("click", drawRestaurant);
document.getElementById("resetBtn").addEventListener("click", resetFilters);
