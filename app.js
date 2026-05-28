/**
 * SkyFlow - Real-time Weather & Lifestyle Dashboard Core Logic
 */

// App State
const state = {
  activeCoords: { lat: 37.566, lon: 126.978 }, // Default: Seoul
  activeLocationName: '서울, 대한민국',
  isFahrenheit: false,
  weatherData: null,
  favorites: [], // Array of { name, lat, lon, country }
  animationFrameId: null,
  activeWeatherTheme: 'sunny', // sunny, cloudy, rainy, snowy, stormy, night
};

// Elements
const el = {
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingText: document.getElementById('loading-text'),
  searchInput: document.getElementById('search-input'),
  searchBtn: document.getElementById('search-btn'),
  autocompleteList: document.getElementById('autocomplete-list'),
  geolocationBtn: document.getElementById('geolocation-btn'),
  unitToggle: document.getElementById('unit-toggle'),
  favoriteToggle: document.getElementById('favorite-toggle'),
  
  // Weather Info Elements
  locationName: document.getElementById('weather-location-name'),
  dateText: document.getElementById('weather-date'),
  currentTemp: document.getElementById('current-temp'),
  tempMinMax: document.getElementById('temp-minmax'),
  weatherIcon: document.getElementById('weather-icon'),
  weatherDescription: document.getElementById('weather-description'),
  
  // Weather Metrics
  feelsLikeTemp: document.getElementById('feels-like-temp'),
  humidity: document.getElementById('weather-humidity'),
  windSpeed: document.getElementById('weather-wind'),
  precipitation: document.getElementById('weather-precipitation'),
  uvIndex: document.getElementById('weather-uv'),
  pressure: document.getElementById('weather-pressure'),
  
  // Recommendation Card Elements
  recClothing: document.getElementById('rec-clothing'),
  recActivity: document.getElementById('rec-activity'),
  recHealth: document.getElementById('rec-health'),
  
  // Containers
  favoritesContainer: document.getElementById('favorites-list-container'),
  hourlyContainer: document.getElementById('hourly-forecast-container'),
  weeklyContainer: document.getElementById('weekly-forecast-container'),
  canvas: document.getElementById('weather-canvas'),
};

// Weather Code Mapping (WMO weather codes)
const weatherCodeMap = {
  0: { desc: '맑음', icon: '<i class="fa-solid fa-sun" style="color: #f59e0b;"></i>', theme: 'sunny' },
  1: { desc: '대체로 맑음', icon: '<i class="fa-solid fa-cloud-sun" style="color: #fbbf24;"></i>', theme: 'cloudy' },
  2: { desc: '구름 조금', icon: '<i class="fa-solid fa-cloud-sun" style="color: #cbd5e1;"></i>', theme: 'cloudy' },
  3: { desc: '흐림', icon: '<i class="fa-solid fa-cloud" style="color: #94a3b8;"></i>', theme: 'cloudy' },
  45: { desc: '안개', icon: '<i class="fa-solid fa-smog" style="color: #cbd5e1;"></i>', theme: 'cloudy' },
  48: { desc: '짙은 안개', icon: '<i class="fa-solid fa-smog" style="color: #94a3b8;"></i>', theme: 'cloudy' },
  51: { desc: '이슬비', icon: '<i class="fa-solid fa-cloud-rain" style="color: #60a5fa;"></i>', theme: 'rainy' },
  53: { desc: '가벼운 이슬비', icon: '<i class="fa-solid fa-cloud-rain" style="color: #60a5fa;"></i>', theme: 'rainy' },
  55: { desc: '강한 이슬비', icon: '<i class="fa-solid fa-cloud-showers-heavy" style="color: #3b82f6;"></i>', theme: 'rainy' },
  56: { desc: '얼어붙는 이슬비', icon: '<i class="fa-solid fa-snowflake" style="color: #93c5fd;"></i>', theme: 'snowy' },
  57: { desc: '얼어붙는 이슬비(강)', icon: '<i class="fa-solid fa-snowflake" style="color: #60a5fa;"></i>', theme: 'snowy' },
  61: { desc: '약한 비', icon: '<i class="fa-solid fa-cloud-rain" style="color: #60a5fa;"></i>', theme: 'rainy' },
  63: { desc: '비', icon: '<i class="fa-solid fa-cloud-rain" style="color: #3b82f6;"></i>', theme: 'rainy' },
  65: { desc: '강한 비', icon: '<i class="fa-solid fa-cloud-showers-heavy" style="color: #2563eb;"></i>', theme: 'rainy' },
  66: { desc: '진눈깨비', icon: '<i class="fa-solid fa-cloud-meatball" style="color: #93c5fd;"></i>', theme: 'snowy' },
  67: { desc: '진눈깨비(강)', icon: '<i class="fa-solid fa-cloud-meatball" style="color: #60a5fa;"></i>', theme: 'snowy' },
  71: { desc: '약한 눈', icon: '<i class="fa-solid fa-snowflake" style="color: #e2e8f0;"></i>', theme: 'snowy' },
  73: { desc: '눈', icon: '<i class="fa-solid fa-snowflake" style="color: #ffffff;"></i>', theme: 'snowy' },
  75: { desc: '폭설', icon: '<i class="fa-solid fa-snowflake" style="color: #93c5fd; filter: drop-shadow(0 0 5px #fff);"></i>', theme: 'snowy' },
  77: { desc: '싸락눈', icon: '<i class="fa-solid fa-snowflake" style="color: #e2e8f0;"></i>', theme: 'snowy' },
  80: { desc: '약한 소나기', icon: '<i class="fa-solid fa-cloud-showers-heavy" style="color: #60a5fa;"></i>', theme: 'rainy' },
  81: { desc: '소나기', icon: '<i class="fa-solid fa-cloud-showers-heavy" style="color: #3b82f6;"></i>', theme: 'rainy' },
  82: { desc: '강한 소나기', icon: '<i class="fa-solid fa-cloud-showers-water" style="color: #1d4ed8;"></i>', theme: 'rainy' },
  85: { desc: '소낙눈', icon: '<i class="fa-solid fa-snowflake" style="color: #e2e8f0;"></i>', theme: 'snowy' },
  86: { desc: '강한 소낙눈', icon: '<i class="fa-solid fa-snowflake" style="color: #93c5fd;"></i>', theme: 'snowy' },
  95: { desc: '뇌우', icon: '<i class="fa-solid fa-cloud-bolt" style="color: #fbbf24;"></i>', theme: 'stormy' },
  96: { desc: '우박을 동반한 뇌우', icon: '<i class="fa-solid fa-cloud-lightning" style="color: #fbbf24;"></i>', theme: 'stormy' },
  99: { desc: '폭우를 동반한 강한 뇌우', icon: '<i class="fa-solid fa-cloud-bolt" style="color: #ef4444; filter: drop-shadow(0 0 8px #f59e0b);"></i>', theme: 'stormy' },
};

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  loadFavorites();
  initCanvas();
  
  // Try Geolocation, otherwise load default (Seoul)
  requestUserLocation();
});

// Setup Event Listeners
function setupEventListeners() {
  // Search Input listener with debouncing
  let searchTimeout = null;
  el.searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    if (query.length < 2) {
      el.autocompleteList.classList.remove('active');
      return;
    }
    searchTimeout = setTimeout(() => {
      fetchGeocodingSuggestions(query);
    }, 350);
  });

  // Hide autocomplete dropdown on click outside
  document.addEventListener('click', (e) => {
    if (!el.searchInput.contains(e.target) && !el.autocompleteList.contains(e.target)) {
      el.autocompleteList.classList.remove('active');
    }
  });

  // Search input select trigger autocomplete if content exists
  el.searchInput.addEventListener('focus', () => {
    if (el.autocompleteList.children.length > 0 && el.searchInput.value.trim().length >= 2) {
      el.autocompleteList.classList.add('active');
    }
  });

  // Search button fallback (triggers first suggestion if available)
  el.searchBtn.addEventListener('click', () => {
    const query = el.searchInput.value.trim();
    if (query.length >= 2) {
      fetchGeocodingSuggestions(query, true); // True to auto-select first item
    }
  });

  // Keypress Enter inside search input
  el.searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const query = el.searchInput.value.trim();
      if (query.length >= 2) {
        fetchGeocodingSuggestions(query, true); // Auto-select first item
      }
    }
  });

  // Geolocation button click
  el.geolocationBtn.addEventListener('click', () => {
    requestUserLocation(true); // Forced request
  });

  // Celsius/Fahrenheit toggle click
  el.unitToggle.addEventListener('click', () => {
    state.isFahrenheit = !state.isFahrenheit;
    el.unitToggle.classList.toggle('fahrenheit', state.isFahrenheit);
    
    // Refresh weather displays without reloading API
    if (state.weatherData) {
      updateUI(state.weatherData);
      renderFavoritesWeather();
    }
  });

  // Favorite toggle click
  el.favoriteToggle.addEventListener('click', () => {
    toggleFavoriteCurrentCity();
  });
  
  // Resize handler for background canvas
  window.addEventListener('resize', resizeCanvas);
}

// Request user location via Geolocation API
function requestUserLocation(forced = false) {
  showLoading('위치 정보를 파악하고 있습니다...');
  
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        state.activeCoords = { lat, lon };
        
        // Reverse Geocode coordinates to get Korean City Name (Approximate)
        fetchLocationName(lat, lon).then((name) => {
          state.activeLocationName = name;
          fetchWeatherData(lat, lon);
        });
      },
      (error) => {
        console.warn('Geolocation failed or denied:', error);
        if (forced) {
          alert('위치 정보 권한이 차단되어 현재 위치를 불러올 수 없습니다. 도시를 직접 검색해주세요!');
        }
        // Fallback: 서울 날씨 가져오기
        state.activeCoords = { lat: 37.566, lon: 126.978 };
        state.activeLocationName = '서울, 대한민국';
        fetchWeatherData(state.activeCoords.lat, state.activeCoords.lon);
      },
      { timeout: 7000 }
    );
  } else {
    console.warn('Geolocation not supported by this browser.');
    fetchWeatherData(state.activeCoords.lat, state.activeCoords.lon);
  }
}

// Reverse Geocode (Coordinate to City Name)
async function fetchLocationName(lat, lon) {
  try {
    // Open-Meteo's geocoding lookup or OpenStreetMap Nominatim API (free, no-key limit-friendly lookup)
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=ko`);
    if (response.ok) {
      const data = await response.json();
      const address = data.address;
      
      // Build a readable name
      const city = address.city || address.town || address.village || address.county || '';
      const stateProv = address.province || address.state || '';
      const country = address.country || '대한민국';
      
      if (city) {
        return `${stateProv ? stateProv + ' ' : ''}${city}, ${country}`;
      }
      return `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`;
    }
  } catch (e) {
    console.error('Reverse geocoding failed:', e);
  }
  return `내 위치, 대한민국`;
}

// Fetch Search Suggestions from Geocoding API
async function fetchGeocodingSuggestions(query, selectFirst = false) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=ko&format=json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Geocoding search failed');
    
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
      if (selectFirst) alert('일치하는 도시를 찾을 수 없습니다.');
      el.autocompleteList.classList.remove('active');
      return;
    }
    
    if (selectFirst) {
      // Pick first result instantly
      const item = data.results[0];
      selectCity(item);
    } else {
      // Render dropdown
      renderAutocompleteDropdown(data.results);
    }
  } catch (error) {
    console.error('Error fetching suggestions:', error);
  }
}

// Render Search Autocomplete Dropdown
function renderAutocompleteDropdown(results) {
  el.autocompleteList.innerHTML = '';
  
  results.forEach(result => {
    const div = document.createElement('div');
    div.className = 'autocomplete-item';
    
    // Extract location info
    const name = result.name || '';
    const adminDiv = [result.admin1, result.country].filter(Boolean).join(', ');
    
    div.innerHTML = `
      <span class="autocomplete-name">${name}</span>
      <span class="autocomplete-admin">${adminDiv}</span>
    `;
    
    div.addEventListener('click', () => {
      selectCity(result);
    });
    
    el.autocompleteList.appendChild(div);
  });
  
  el.autocompleteList.classList.add('active');
}

// Handle City Selection
function selectCity(city) {
  el.autocompleteList.classList.remove('active');
  el.searchInput.value = '';
  
  state.activeCoords = { lat: city.latitude, lon: city.longitude };
  
  // Format readable location string
  const cityKorean = city.name || '알 수 없는 지역';
  const countryKorean = city.country || '';
  state.activeLocationName = `${cityKorean}${countryKorean ? ', ' + countryKorean : ''}`;
  
  fetchWeatherData(city.latitude, city.longitude);
}

// Fetch Full Weather Data
async function fetchWeatherData(lat, lon) {
  showLoading('실시간 기상 상황을 수집하고 있습니다...');
  
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,pressure_msl,uv_index&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Weather API request failed');
    
    const data = await response.json();
    state.weatherData = data;
    
    // Update User Interface
    updateUI(data);
    
    // Hide Loading
    hideLoading();
  } catch (error) {
    console.error('Error fetching weather:', error);
    hideLoading();
    alert('날씨 데이터를 가져오는 도중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
  }
}

// Helper Conversions
function formatTemp(celsius) {
  if (state.isFahrenheit) {
    return Math.round((celsius * 9) / 5 + 32) + '°F';
  }
  return Math.round(celsius) + '°C';
}

function translateWindSpeed(kmh) {
  // Convert km/h to m/s
  return (kmh / 3.6).toFixed(1) + ' m/s';
}

function getUVLevel(index) {
  if (index === undefined || index === null || isNaN(index)) {
    return '0 (낮음)';
  }
  if (index <= 2) return `${Math.round(index)} (낮음)`;
  if (index <= 5) return `${Math.round(index)} (보통)`;
  if (index <= 7) return `${Math.round(index)} (높음)`;
  if (index <= 10) return `${Math.round(index)} (매우 높음)`;
  return `${Math.round(index)} (위험)`;
}

// Format DateTime
function updateDateDisplay(timezoneString) {
  const options = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: timezoneString
  };
  const formatter = new Intl.DateTimeFormat('ko-KR', options);
  el.dateText.textContent = formatter.format(new Date());
}

// Update UI Elements
function updateUI(data) {
  const current = data.current;
  const hourly = data.hourly;
  const daily = data.daily;
  
  // 1. Current Location & Date
  el.locationName.textContent = state.activeLocationName;
  updateDateDisplay(data.timezone);
  
  // 2. Temperatures
  el.currentTemp.textContent = formatTemp(current.temperature_2m);
  
  const todayMax = daily.temperature_2m_max[0];
  const todayMin = daily.temperature_2m_min[0];
  el.tempMinMax.textContent = `최고 ${formatTemp(todayMax)} / 최저 ${formatTemp(todayMin)}`;
  
  // 3. Weather Condition & Icon
  const wCode = current.weather_code;
  const isDay = current.is_day;
  const weatherMeta = weatherCodeMap[wCode] || { desc: '알 수 없음', icon: '<i class="fa-solid fa-question"></i>', theme: 'sunny' };
  
  el.weatherDescription.textContent = weatherMeta.desc;
  
  // Update state theme for canvas and gradient background
  let theme = weatherMeta.theme;
  if (isDay === 0) {
    theme = 'night'; // Default night theme
    // Keep stormy/snowy/rainy canvas effects even if night, but adjust styling
    if (['rainy', 'snowy', 'stormy'].includes(weatherMeta.theme)) {
      state.activeWeatherTheme = weatherMeta.theme + '-night';
    } else {
      state.activeWeatherTheme = 'night';
    }
  } else {
    state.activeWeatherTheme = theme;
  }
  
  // Adjust Icon based on isDay
  let iconHtml = weatherMeta.icon;
  if (isDay === 0 && wCode === 0) {
    iconHtml = '<i class="fa-solid fa-moon" style="color: #e2e8f0;"></i>';
  } else if (isDay === 0 && (wCode === 1 || wCode === 2)) {
    iconHtml = '<i class="fa-solid fa-cloud-moon" style="color: #cbd5e1;"></i>';
  }
  el.weatherIcon.innerHTML = iconHtml;
  
  // Update Theme styling class on body
  applyThemeBodyClass(theme, isDay);
  
  // 4. Details Metrics
  el.feelsLikeTemp.textContent = formatTemp(current.apparent_temperature);
  el.humidity.textContent = `${current.relative_humidity_2m}%`;
  el.windSpeed.textContent = translateWindSpeed(current.wind_speed_10m);
  el.precipitation.textContent = `${daily.precipitation_probability_max[0]}%`;
  el.uvIndex.textContent = getUVLevel(current.uv_index);
  el.pressure.textContent = `${Math.round(current.pressure_msl)} hPa`;
  
  // 5. Favorite Star Icon Active Check
  checkFavoriteButtonState();
  
  // 6. AI Smart Recommendations
  generateRecommendations(current, daily);
  
  // 7. Render Hourly Forecast Slider
  renderHourlyForecast(hourly, data.timezone);
  
  // 8. Render 7-Day Forecast list
  renderWeeklyForecast(daily);
  
  // 9. Re-init weather particles on theme update
  setWeatherAnimation(state.activeWeatherTheme);
}

// Change dynamic CSS theme on Body
function applyThemeBodyClass(theme, isDay) {
  // Remove all theme classes
  document.body.classList.remove('theme-sunny', 'theme-cloudy', 'theme-rainy', 'theme-snowy', 'theme-stormy', 'theme-night');
  
  let themeClass = 'theme-night';
  if (isDay === 1) {
    if (theme === 'sunny') themeClass = 'theme-sunny';
    else if (theme === 'cloudy') themeClass = 'theme-cloudy';
    else if (theme === 'rainy') themeClass = 'theme-rainy';
    else if (theme === 'snowy') themeClass = 'theme-snowy';
    else if (theme === 'stormy') themeClass = 'theme-stormy';
  }
  
  document.body.classList.add(themeClass);
  
  // Directly transition body background color via CSS styling matching styles in stylesheet
  let bgGradient = '';
  switch (themeClass) {
    case 'theme-sunny':
      bgGradient = 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)';
      break;
    case 'theme-cloudy':
      bgGradient = 'linear-gradient(135deg, #788b9c 0%, #465563 100%)';
      break;
    case 'theme-rainy':
      bgGradient = 'linear-gradient(135deg, #374151 0%, #1f2937 100%)';
      break;
    case 'theme-snowy':
      bgGradient = 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)';
      break;
    case 'theme-stormy':
      bgGradient = 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)';
      break;
    case 'theme-night':
    default:
      bgGradient = 'linear-gradient(135deg, #0f172a 0%, #020617 100%)';
      break;
  }
  document.body.style.background = bgGradient;
}

// Generate lifestyle tips dynamically based on actual parameters
function generateRecommendations(current, daily) {
  const temp = current.temperature_2m;
  const wind = current.wind_speed_10m;
  const precipProb = daily.precipitation_probability_max[0];
  const uv = current.uv_index;
  const hum = current.relative_humidity_2m;
  
  // 1. Clothing Suggestion
  let clothing = '';
  if (temp >= 28) {
    clothing = '기온이 매우 높습니다. 얇은 반팔과 반바지, 통풍이 잘되는 린넨 소재 의류를 추천합니다. 땀을 닦을 손수건을 지참하면 좋습니다.';
  } else if (temp >= 23) {
    clothing = '가볍고 쾌적하게 입기 좋은 날씨입니다. 얇은 면바지, 반팔 티셔츠, 가벼운 원피스가 제격입니다.';
  } else if (temp >= 17) {
    clothing = '활동하기 쾌적하지만 아침저녁으로 다소 선선합니다. 긴소매 셔츠, 슬랙스, 얇은 카디건이나 면자켓을 들고 다니는 것을 추천합니다.';
  } else if (temp >= 12) {
    clothing = '적당히 쌀쌀합니다. 자켓, 야상 점퍼, 도톰한 가디건, 니트웨어 등의 겹쳐입기 스타일로 수시로 체온을 조절해 주세요.';
  } else if (temp >= 6) {
    clothing = '공기가 꽤 차갑습니다. 도톰한 코트, 가죽 자켓, 후드나 경량 패딩이 좋으며, 목을 따뜻하게 보호할 목폴라나 스카프가 유용합니다.';
  } else {
    clothing = '추운 겨울 날씨입니다. 두꺼운 패딩이나 겨울 코트, 장갑, 귀도리 및 방한용 히트텍 착용을 권장합니다. 체온 유지에 신경 쓰세요!';
  }
  
  if (wind >= 18) { // Over 5 m/s (~18 km/h)
    clothing += ' 찬 바람이 쌩쌩 부니 바람막이 재킷이나 든든한 외투를 준비하시는 것이 좋습니다.';
  }
  if (precipProb >= 50) {
    clothing += ' 비 소식이 있으니 물이 잘 스며들지 않는 신발과 가방을 메시는 것을 추천합니다.';
  }
  el.recClothing.textContent = clothing;
  
  // 2. Activity Index
  let activity = '';
  let indexVal = 80;
  
  const wCode = current.weather_code;
  const isRain = [51,53,55,61,63,65,80,81,82,95,96,99].includes(wCode);
  const isSnow = [56,57,66,67,71,73,75,77,85,86].includes(wCode);
  
  if (isRain) {
    indexVal = 20;
    activity = `활동 지수 ${indexVal}% (매우 낮음) - 거센 비나 뇌우로 길이 젖고 미끄럽습니다. 조깅 대신 실내 피트니스나 북카페 방문, 영화 관람 등 실내 데이트를 권해드립니다.`;
  } else if (isSnow) {
    indexVal = 40;
    activity = `활동 지수 ${indexVal}% (다소 낮음) - 눈이 내려 미끄러우니 낙상 사고에 조심해야 합니다. 야외 활동은 가벼운 걷기나 눈사람 만들기에 만족하고, 되도록 대중교통을 이용하세요.`;
  } else if (temp >= 33 || temp <= -7) {
    indexVal = 30;
    activity = `활동 지수 ${indexVal}% (낮음) - 극단적인 혹서기/혹한기 기온입니다. 탈수 및 동상 위험이 있으니 체육관, 도서관 등 냉난방이 원활한 실내 다중이용시설을 활용하세요.`;
  } else if (temp >= 15 && temp <= 25 && wind < 15) {
    indexVal = 95;
    activity = `활동 지수 ${indexVal}% (최상) - 시원한 바람과 기분 좋은 햇살이 함께합니다! 러닝, 자전거 하이킹, 등산 또는 테니스 게임을 즐기기에 최고로 아름다운 날씨입니다.`;
  } else {
    indexVal = 70;
    activity = `활동 지수 ${indexVal}% (좋음) - 운동하기에 무난한 기상 상황입니다. 약간 흐릴 수 있으나 자외선이 덜해 오히려 야외 산책이나 필드 스포츠를 하기에 편안할 수 있습니다.`;
  }
  el.recActivity.textContent = activity;
  
  // 3. Health Guide
  let health = '';
  if (uv >= 6) {
    health = `자외선 지수 ${Math.round(uv)}로 높음! 피부 손상 우려가 있으니 외출 30분 전 자외선 차단제를 필히 바르고 선글라스와 챙 넓은 모자를 구비하세요.`;
  } else if (hum >= 75) {
    health = `습도가 ${hum}%로 매우 높습니다. 눅눅함으로 인해 불쾌지수가 상승할 수 있으니 실내 에어컨이나 제습기를 켜서 적정 습도(40~60%)를 조절하세요.`;
  } else if (hum <= 25) {
    health = `실내외 대기가 매우 건조(${hum}%)하여 감기 바이러스 침투와 안구건조증이 생기기 쉽습니다. 물을 수시로 컵으로 채워 마시고 립밤을 발라 보호하세요.`;
  } else {
    health = '기온과 습도 밸런스가 매우 탁월한 쾌적한 하루입니다. 환기를 자주 실시하고 가벼운 스트레칭으로 지친 생체 리듬을 리프레시 하세요.';
  }
  el.recHealth.textContent = health;
}

// Render 24-Hour Forecast
function renderHourlyForecast(hourly, timezone) {
  el.hourlyContainer.innerHTML = '';
  
  // Get current local hour index
  const localTime = new Date(new Date().toLocaleString('en-US', { timeZone: timezone }));
  const currentHour = localTime.getHours();
  
  // We extract 24 data points starting from nearest hour
  // Find index in hourly.time array matching current date and hour
  let startIndex = 0;
  const nowFormatted = localTime.toISOString().substring(0, 13); // "YYYY-MM-DDTHH"
  
  for (let i = 0; i < hourly.time.length; i++) {
    if (hourly.time[i].substring(0, 13) >= nowFormatted) {
      startIndex = i;
      break;
    }
  }
  
  for (let idx = startIndex; idx < Math.min(startIndex + 24, hourly.time.length); idx++) {
    const timeVal = new Date(hourly.time[idx]);
    let displayHour = timeVal.getHours();
    const period = displayHour >= 12 ? '오후' : '오전';
    
    // Formatting: e.g. "오후 3시", "오전 9시"
    if (displayHour > 12) displayHour -= 12;
    if (displayHour === 0) displayHour = 12;
    const timeLabel = `${period} ${displayHour}시`;
    
    // If it is the first element, mark as "지금"
    const labelText = idx === startIndex ? '지금' : timeLabel;
    
    const tempVal = hourly.temperature_2m[idx];
    const wCode = hourly.weather_code[idx];
    const pop = hourly.precipitation_probability[idx];
    
    const weatherMeta = weatherCodeMap[wCode] || { desc: '흐림', icon: '<i class="fa-solid fa-cloud"></i>' };
    
    const div = document.createElement('div');
    div.className = 'hourly-item';
    
    // Rainfall indicator
    const popHtml = pop > 15 ? `<span class="hourly-pop"><i class="fa-solid fa-umbrella"></i> ${pop}%</span>` : '';
    
    div.innerHTML = `
      <span class="hourly-time">${labelText}</span>
      <span class="hourly-icon">${weatherMeta.icon}</span>
      <span class="hourly-temp">${formatTemp(tempVal)}</span>
      ${popHtml}
    `;
    
    el.hourlyContainer.appendChild(div);
  }
}

// Render 7-Day Forecast List
function renderWeeklyForecast(daily) {
  el.weeklyContainer.innerHTML = '';
  
  // Min Max Absolute for Temperature Bar Scaling
  const allMaxTemps = daily.temperature_2m_max;
  const allMinTemps = daily.temperature_2m_min;
  const absoluteMax = Math.max(...allMaxTemps);
  const absoluteMin = Math.min(...allMinTemps);
  const totalTempRange = absoluteMax - absoluteMin || 1;
  
  for (let i = 0; i < daily.time.length; i++) {
    const dateVal = new Date(daily.time[i]);
    
    // Convert to Day text
    let dayName = dateVal.toLocaleDateString('ko-KR', { weekday: 'short' });
    if (i === 0) dayName = '오늘';
    else if (i === 1) dayName = '내일';
    
    const maxT = daily.temperature_2m_max[i];
    const minT = daily.temperature_2m_min[i];
    const wCode = daily.weather_code[i];
    const pop = daily.precipitation_probability_max[i];
    
    const weatherMeta = weatherCodeMap[wCode] || { desc: '흐림', icon: '<i class="fa-solid fa-cloud"></i>' };
    
    const div = document.createElement('div');
    div.className = 'weekly-item';
    
    // Calculate percentage coordinates for gradient temperature bar
    const minPercent = ((minT - absoluteMin) / totalTempRange) * 100;
    const maxPercent = ((maxT - absoluteMin) / totalTempRange) * 100;
    const barWidth = maxPercent - minPercent;
    
    const popHtml = pop > 15 ? `<span class="weekly-pop"><i class="fa-solid fa-umbrella"></i> ${pop}%</span>` : `<span></span>`;
    
    div.innerHTML = `
      <div class="weekly-day">${dayName}요일</div>
      <div class="weekly-condition">
        <span class="weekly-icon">${weatherMeta.icon}</span>
        <span class="weekly-desc">${weatherMeta.desc}</span>
      </div>
      ${popHtml}
      <div class="weekly-temp-range">
        <div class="temp-bar-wrapper">
          <span class="temp-val min">${formatTemp(minT)}</span>
          <div class="temp-bar">
            <div class="temp-bar-fill" style="left: ${minPercent}%; width: ${barWidth}%;"></div>
          </div>
          <span class="temp-val">${formatTemp(maxT)}</span>
        </div>
      </div>
    `;
    
    el.weeklyContainer.appendChild(div);
  }
}

// Favorite Cities list local storage handlers
function loadFavorites() {
  const stored = localStorage.getItem('skyflow_favorites');
  if (stored) {
    try {
      state.favorites = JSON.parse(stored);
    } catch (e) {
      console.error(e);
      state.favorites = [];
    }
  } else {
    // Default initial mock suggestions
    state.favorites = [
      { name: '도쿄', lat: 35.689, lon: 139.691, country: '일본' },
      { name: '뉴욕', lat: 40.7128, lon: -74.006, country: '미국' },
      { name: '런던', lat: 51.5074, lon: -0.1278, country: '영국' }
    ];
    saveFavoritesToLocalStorage();
  }
  renderFavoritesWeather();
}

function saveFavoritesToLocalStorage() {
  localStorage.setItem('skyflow_favorites', JSON.stringify(state.favorites));
}

// Fetch and Render Favorite Cities weather
async function renderFavoritesWeather() {
  if (state.favorites.length === 0) {
    el.favoritesContainer.innerHTML = `
      <div class="no-favorites">
        즐겨찾는 도시가 없습니다. 현재 날씨 카드의 별 아이콘을 눌러 추가해보세요!
      </div>
    `;
    return;
  }
  
  try {
    // Create multi-location API call
    const lats = state.favorites.map(f => f.lat).join(',');
    const lons = state.favorites.map(f => f.lon).join(',');
    
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Multi-favorites fetch failed');
    
    const rawData = await response.json();
    
    // Normalize response: Open-Meteo returns array if multiple lat/lon, but object if only 1 location is passed!
    const dataList = Array.isArray(rawData) ? rawData : [rawData];
    
    el.favoritesContainer.innerHTML = '';
    
    state.favorites.forEach((fav, index) => {
      const data = dataList[index];
      if (!data || !data.current) return;
      
      const temp = data.current.temperature_2m;
      const wCode = data.current.weather_code;
      const weatherMeta = weatherCodeMap[wCode] || { desc: '흐림', icon: '<i class="fa-solid fa-cloud"></i>' };
      
      const card = document.createElement('div');
      card.className = 'favorite-card';
      
      card.innerHTML = `
        <div class="fav-info">
          <span class="fav-name">${fav.name}</span>
          <span class="fav-country">${fav.country || ''}</span>
        </div>
        <div class="fav-weather">
          <span class="fav-icon">${weatherMeta.icon}</span>
          <span class="fav-temp">${formatTemp(temp)}</span>
          <button class="fav-remove-btn" title="삭제" data-index="${index}">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      `;
      
      // Click to select favorite city
      card.addEventListener('click', (e) => {
        // Prevent trigger if clicking remove trash icon
        if (e.target.closest('.fav-remove-btn')) return;
        
        state.activeCoords = { lat: fav.lat, lon: fav.lon };
        state.activeLocationName = fav.name + (fav.country ? `, ${fav.country}` : '');
        fetchWeatherData(fav.lat, fav.lon);
      });
      
      // Trash button listener
      const trashBtn = card.querySelector('.fav-remove-btn');
      trashBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const removeIdx = parseInt(trashBtn.getAttribute('data-index'), 10);
        removeFavoriteCity(removeIdx);
      });
      
      el.favoritesContainer.appendChild(card);
    });
  } catch (error) {
    console.error('Favorites loading failed:', error);
    // Simple textual fallbacks without temps
    el.favoritesContainer.innerHTML = '';
    state.favorites.forEach((fav, index) => {
      const card = document.createElement('div');
      card.className = 'favorite-card';
      card.innerHTML = `
        <div class="fav-info">
          <span class="fav-name">${fav.name}</span>
          <span class="fav-country">${fav.country || ''}</span>
        </div>
        <div class="fav-weather">
          <button class="fav-remove-btn" title="삭제" data-index="${index}">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        if (e.target.closest('.fav-remove-btn')) return;
        state.activeCoords = { lat: fav.lat, lon: fav.lon };
        state.activeLocationName = fav.name;
        fetchWeatherData(fav.lat, fav.lon);
      });
      card.querySelector('.fav-remove-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        removeFavoriteCity(index);
      });
      el.favoritesContainer.appendChild(card);
    });
  }
}

// Favorite List Add/Remove Checkers
function checkFavoriteButtonState() {
  const isFav = state.favorites.some(
    f => Math.abs(f.lat - state.activeCoords.lat) < 0.005 && 
         Math.abs(f.lon - state.activeCoords.lon) < 0.005
  );
  
  if (isFav) {
    el.favoriteToggle.classList.add('active');
    el.favoriteToggle.innerHTML = '<i class="fa-solid fa-star"></i>';
    el.favoriteToggle.setAttribute('title', '즐겨찾기에서 제거');
  } else {
    el.favoriteToggle.classList.remove('active');
    el.favoriteToggle.innerHTML = '<i class="fa-regular fa-star"></i>';
    el.favoriteToggle.setAttribute('title', '즐겨찾기에 저장');
  }
}

function toggleFavoriteCurrentCity() {
  const activeIdx = state.favorites.findIndex(
    f => Math.abs(f.lat - state.activeCoords.lat) < 0.005 && 
         Math.abs(f.lon - state.activeCoords.lon) < 0.005
  );
  
  if (activeIdx > -1) {
    // Remove from favorites
    state.favorites.splice(activeIdx, 1);
  } else {
    // Add to favorites
    // Split name to simple name and country
    const parts = state.activeLocationName.split(',');
    const nameStr = parts[0].trim();
    const countryStr = parts[1] ? parts[1].trim() : '';
    
    state.favorites.push({
      name: nameStr,
      lat: state.activeCoords.lat,
      lon: state.activeCoords.lon,
      country: countryStr
    });
  }
  
  saveFavoritesToLocalStorage();
  checkFavoriteButtonState();
  renderFavoritesWeather();
}

function removeFavoriteCity(index) {
  state.favorites.splice(index, 1);
  saveFavoritesToLocalStorage();
  checkFavoriteButtonState();
  renderFavoritesWeather();
}

// UI Loading Mask Handlers
function showLoading(message) {
  if (message) el.loadingText.textContent = message;
  el.loadingOverlay.style.display = 'flex';
  el.loadingOverlay.style.opacity = '1';
}

function hideLoading() {
  el.loadingOverlay.style.opacity = '0';
  setTimeout(() => {
    el.loadingOverlay.style.display = 'none';
  }, 500);
}

// -----------------------------------------------------
// HTML5 Canvas Weather Animation Engine
// -----------------------------------------------------
let canvasCtx = null;
let particles = [];
let animTheme = 'sunny';

function initCanvas() {
  canvasCtx = el.canvas.getContext('2d');
  resizeCanvas();
}

function resizeCanvas() {
  el.canvas.width = window.innerWidth;
  el.canvas.height = window.innerHeight;
  // Re-init particles on screen size change to spread evenly
  setWeatherAnimation(state.activeWeatherTheme);
}

class WeatherParticle {
  constructor(type, canvasWidth, canvasHeight) {
    this.type = type;
    this.reset(canvasWidth, canvasHeight, true);
  }

  reset(w, h, initial = false) {
    this.x = Math.random() * w;
    this.y = initial ? Math.random() * h : -20;
    
    if (this.type === 'rainy' || this.type === 'rainy-night') {
      this.size = Math.random() * 2 + 1; // Rain stroke thickness
      this.length = Math.random() * 20 + 15; // Rain stroke length
      this.vy = Math.random() * 15 + 15; // Speed falling down
      this.vx = -1.5; // Slight drift
      this.alpha = Math.random() * 0.4 + 0.3;
      this.color = `rgba(156, 163, 175, ${this.alpha})`;
    } 
    else if (this.type === 'snowy' || this.type === 'snowy-night') {
      this.size = Math.random() * 4 + 1.5; // Snowflake radius
      this.vy = Math.random() * 1.5 + 0.8; // Falling speed
      this.vx = Math.random() * 1 - 0.5; // Wind sway
      this.alpha = Math.random() * 0.5 + 0.4;
      this.color = `rgba(255, 255, 255, ${this.alpha})`;
      this.swaySpeed = Math.random() * 0.02 + 0.01;
      this.swayWidth = Math.random() * 1.5 + 0.5;
      this.swayOffset = Math.random() * 100;
    } 
    else if (this.type === 'cloudy') {
      // Drift mist
      this.x = initial ? Math.random() * w : -300;
      this.y = Math.random() * h;
      this.size = Math.random() * 150 + 100; // Radius of mist circles
      this.vy = 0;
      this.vx = Math.random() * 0.15 + 0.05; // Extremely slow drift
      this.alpha = Math.random() * 0.04 + 0.01; // Barely visible glass haze
      this.color = `rgba(255, 255, 255, ${this.alpha})`;
    } 
    else if (this.type === 'stormy' || this.type === 'stormy-night') {
      this.size = Math.random() * 2 + 1;
      this.length = Math.random() * 25 + 20;
      this.vy = Math.random() * 22 + 18; // Heavy fast storm
      this.vx = -4; // Slanted storm wind
      this.alpha = Math.random() * 0.5 + 0.3;
      this.color = `rgba(147, 197, 253, ${this.alpha})`;
    } 
    else if (this.type === 'night' || this.type === 'night-night') {
      // Star fields
      this.x = Math.random() * w;
      this.y = Math.random() * h;
      this.size = Math.random() * 1.2 + 0.5;
      this.alpha = Math.random() * 0.7 + 0.2;
      this.twinkleSpeed = Math.random() * 0.015 + 0.005;
      this.color = `rgba(255, 255, 255, ${this.alpha})`;
      this.twinkleDir = Math.random() > 0.5 ? 1 : -1;
    }
    else { // Sunny
      // Floating warm sun dust particles
      this.size = Math.random() * 3 + 1;
      this.vy = -(Math.random() * 0.4 + 0.1); // Float upwards
      this.vx = Math.random() * 0.4 - 0.2;
      this.alpha = Math.random() * 0.15 + 0.05;
      this.color = `rgba(253, 186, 116, ${this.alpha})`;
    }
  }

  update(w, h) {
    if (this.type === 'snowy' || this.type === 'snowy-night') {
      this.y += this.vy;
      this.swayOffset += this.swaySpeed;
      this.x += this.vx + Math.sin(this.swayOffset) * this.swayWidth;
      
      if (this.y > h || this.x < -10 || this.x > w + 10) {
        this.reset(w, h);
      }
    } 
    else if (this.type === 'rainy' || this.type === 'rainy-night' || this.type === 'stormy' || this.type === 'stormy-night') {
      this.y += this.vy;
      this.x += this.vx;
      
      if (this.y > h || this.x < -40) {
        this.reset(w, h);
      }
    } 
    else if (this.type === 'cloudy') {
      this.x += this.vx;
      if (this.x > w + this.size * 2) {
        this.reset(w, h);
        this.x = -this.size * 2;
      }
    } 
    else if (this.type === 'night') {
      // Star twinkling
      this.alpha += this.twinkleSpeed * this.twinkleDir;
      if (this.alpha > 0.9) {
        this.twinkleDir = -1;
      } else if (this.alpha < 0.1) {
        this.twinkleDir = 1;
      }
      this.color = `rgba(255, 255, 255, ${this.alpha})`;
    } 
    else { // Sunny
      this.y += this.vy;
      this.x += this.vx;
      if (this.y < -10 || this.x < -10 || this.x > w + 10) {
        this.reset(w, h);
        this.y = h + 10;
      }
    }
  }

  draw(ctx) {
    ctx.beginPath();
    if (this.type === 'rainy' || this.type === 'rainy-night' || this.type === 'stormy' || this.type === 'stormy-night') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.size;
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + this.vx * 0.5, this.y + this.length);
      ctx.stroke();
    } 
    else if (this.type === 'cloudy') {
      ctx.fillStyle = this.color;
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    } 
    else { // Sunny, Snowy, Night stars
      ctx.fillStyle = this.color;
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Lightning variables for stormy weather
let lightningFlash = 0; // 0 = off, >0 alpha value
let nextLightningTime = 0;

function setWeatherAnimation(theme) {
  animTheme = theme;
  particles = [];
  
  if (canvasCtx === null) return;
  
  const w = el.canvas.width;
  const h = el.canvas.height;
  
  let particleCount = 100;
  if (theme === 'rainy' || theme === 'rainy-night') {
    particleCount = 140;
  } else if (theme === 'snowy' || theme === 'snowy-night') {
    particleCount = 150;
  } else if (theme === 'cloudy') {
    particleCount = 20; // Fewer but larger mists
  } else if (theme === 'stormy' || theme === 'stormy-night') {
    particleCount = 180;
    nextLightningTime = Date.now() + Math.random() * 4000 + 2000;
  } else if (theme === 'night') {
    particleCount = 150; // Twinkling stars
  } else {
    particleCount = 40; // Sunny light dusts
  }
  
  for (let i = 0; i < particleCount; i++) {
    particles.push(new WeatherParticle(theme, w, h));
  }
  
  // Start loop if not already running
  if (state.animationFrameId === null) {
    tickAnimation();
  }
}

function tickAnimation() {
  if (!canvasCtx) return;
  
  const w = el.canvas.width;
  const h = el.canvas.height;
  
  // Clear screen
  canvasCtx.clearRect(0, 0, w, h);
  
  // Handle Lightning flashes for storms
  if (animTheme.includes('stormy')) {
    const now = Date.now();
    if (now > nextLightningTime) {
      lightningFlash = Math.random() * 0.7 + 0.1; // Flash intensity
      nextLightningTime = now + Math.random() * 6000 + 3000; // Schedule next flash
    }
    
    if (lightningFlash > 0) {
      canvasCtx.fillStyle = `rgba(255, 255, 255, ${lightningFlash})`;
      canvasCtx.fillRect(0, 0, w, h);
      lightningFlash -= 0.04; // Fade flash out rapidly
    }
  }
  
  // Update and draw particles
  particles.forEach(p => {
    p.update(w, h);
    p.draw(canvasCtx);
  });
  
  state.animationFrameId = requestAnimationFrame(tickAnimation);
}
