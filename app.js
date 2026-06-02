const STORAGE_KEY = 'fittrack.activities';
const DEFAULT_GOALS = {
  steps: 10000,
  calories: 500,
  workouts: 3,
};

const activityForm = document.getElementById('activityForm');
const activityDate = document.getElementById('activityDate');
const activityType = document.getElementById('activityType');
const durationInput = document.getElementById('duration');
const caloriesInput = document.getElementById('calories');
const stepsInput = document.getElementById('steps');
const activityLog = document.getElementById('activityLog');
const resetButton = document.getElementById('resetButton');

const todayStepsEl = document.getElementById('todaySteps');
const todayCaloriesEl = document.getElementById('todayCalories');
const todayWorkoutsEl = document.getElementById('todayWorkouts');
const stepsProgress = document.getElementById('stepsProgress');
const caloriesProgress = document.getElementById('caloriesProgress');
const workoutsProgress = document.getElementById('workoutsProgress');
const weeklyGraph = document.getElementById('weeklyGraph');

function getSavedActivities() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn('Could not parse saved fitness data', error);
    return [];
  }
}

function saveActivities(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function formatDate(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' });
}

function getWeekDates() {
  const today = new Date();
  const days = [];
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));

  for (let index = 0; index < 7; index += 1) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    days.push(date.toISOString().slice(0, 10));
  }

  return days;
}

function getAggregates(activities) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayActivities = activities.filter((activity) => activity.date === todayKey);

  const daily = {
    steps: todayActivities.reduce((sum, item) => sum + (item.steps || 0), 0),
    calories: todayActivities.reduce((sum, item) => sum + item.calories, 0),
    workouts: todayActivities.length,
  };

  const weekDates = getWeekDates();
  const weekly = weekDates.map((day) => {
    const dayActivities = activities.filter((item) => item.date === day);
    return {
      date: day,
      label: new Date(day + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short' }),
      steps: dayActivities.reduce((sum, item) => sum + (item.steps || 0), 0),
      calories: dayActivities.reduce((sum, item) => sum + item.calories, 0),
      workouts: dayActivities.length,
    };
  });

  return { daily, weekly };
}

function updateSummary(aggregates) {
  todayStepsEl.textContent = aggregates.daily.steps.toLocaleString();
  todayCaloriesEl.textContent = aggregates.daily.calories.toLocaleString();
  todayWorkoutsEl.textContent = aggregates.daily.workouts;

  stepsProgress.style.width = `${Math.min((aggregates.daily.steps / DEFAULT_GOALS.steps) * 100, 100)}%`;
  caloriesProgress.style.width = `${Math.min((aggregates.daily.calories / DEFAULT_GOALS.calories) * 100, 100)}%`;
  workoutsProgress.style.width = `${Math.min((aggregates.daily.workouts / DEFAULT_GOALS.workouts) * 100, 100)}%`;
}

function renderWeeklyGraph(weeklyData) {
  weeklyGraph.innerHTML = '';

  const metrics = [
    { name: 'Steps', key: 'steps', className: 'bar-steps' },
    { name: 'Calories', key: 'calories', className: 'bar-calories' },
    { name: 'Workouts', key: 'workouts', className: 'bar-workouts' },
  ];

  metrics.forEach((metric) => {
    const metricMax = Math.max(...weeklyData.map((item) => item[metric.key]), DEFAULT_GOALS[metric.key]);
    const row = document.createElement('div');
    row.className = 'graph-row';
    const graphName = document.createElement('div');
    graphName.className = 'graph-name';
    graphName.textContent = metric.name;
    const graphBars = document.createElement('div');
    graphBars.className = 'graph-bars';

    weeklyData.forEach((item) => {
      const graphBar = document.createElement('div');
      graphBar.className = 'graph-bar';
      const dayLabel = document.createElement('span');
      dayLabel.className = 'bar-label';
      dayLabel.textContent = item.label;
      const barTrack = document.createElement('div');
      barTrack.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = `bar-fill ${metric.className}`;
      const widthPct = metricMax === 0 ? 0 : (item[metric.key] / metricMax) * 100;
      fill.style.width = `${Math.max(Math.min(widthPct, 100), 2)}%`;
      barTrack.appendChild(fill);
      const valueText = document.createElement('span');
      valueText.textContent = item[metric.key];
      graphBar.appendChild(dayLabel);
      graphBar.appendChild(barTrack);
      graphBar.appendChild(valueText);
      graphBars.appendChild(graphBar);
    });

    row.appendChild(graphName);
    row.appendChild(graphBars);
    weeklyGraph.appendChild(row);
  });
}

function renderLog(activities) {
  activityLog.innerHTML = '';
  if (!activities.length) {
    const empty = document.createElement('div');
    empty.className = 'log-entry';
    empty.innerHTML = '<p style="margin:0;color:#9bb0cc;">No activities logged yet. Start by adding a workout to track your progress.</p>';
    activityLog.appendChild(empty);
    return;
  }

  const sorted = [...activities].sort((a, b) => new Date(b.date) - new Date(a.date));
  sorted.forEach((activity) => {
    const entry = document.createElement('article');
    entry.className = 'log-entry';
    const header = document.createElement('header');
    const title = document.createElement('h3');
    title.textContent = activity.type;
    const timestamp = document.createElement('time');
    timestamp.textContent = formatDate(activity.date);
    header.appendChild(title);
    header.appendChild(timestamp);

    const meta = document.createElement('div');
    meta.className = 'entry-meta';
    meta.textContent = `Duration: ${activity.duration} min`;

    const stats = document.createElement('div');
    stats.className = 'entry-stats';
    const caloriesPill = document.createElement('span');
    caloriesPill.className = 'entry-pill';
    caloriesPill.textContent = `🔥 ${activity.calories} kcal`;
    const stepsPill = document.createElement('span');
    stepsPill.className = 'entry-pill';
    stepsPill.textContent = `👟 ${activity.steps || 0} steps`;
    const datePill = document.createElement('span');
    datePill.className = 'entry-pill';
    datePill.textContent = `📅 ${activity.date}`;
    stats.appendChild(caloriesPill);
    stats.appendChild(stepsPill);
    stats.appendChild(datePill);

    entry.appendChild(header);
    entry.appendChild(meta);
    entry.appendChild(stats);
    activityLog.appendChild(entry);
  });
}

function updateApp() {
  const activities = getSavedActivities();
  const aggregates = getAggregates(activities);
  updateSummary(aggregates);
  renderWeeklyGraph(aggregates.weekly);
  renderLog(activities);
}

function resetData() {
  if (!confirm('Clear all saved fitness records? This cannot be undone.')) return;
  localStorage.removeItem(STORAGE_KEY);
  updateApp();
}

activityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const date = activityDate.value;
  const type = activityType.value;
  const duration = Number(durationInput.value);
  const calories = Number(caloriesInput.value);
  const steps = Number(stepsInput.value || 0);

  if (!date || !type || !duration || !calories) {
    alert('Please complete all required fields.');
    return;
  }

  const newEntry = {
    id: Date.now().toString(),
    date,
    type,
    duration,
    calories,
    steps,
  };

  const activities = getSavedActivities();
  activities.push(newEntry);
  saveActivities(activities);
  activityForm.reset();
  activityDate.value = new Date().toISOString().slice(0, 10);
  updateApp();
});

resetButton.addEventListener('click', resetData);

window.addEventListener('DOMContentLoaded', () => {
  activityDate.value = new Date().toISOString().slice(0, 10);
  updateApp();
});
