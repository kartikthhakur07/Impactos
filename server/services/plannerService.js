import { AppError } from './githubService.js';
import { callGroqJson } from './aiClient.js';

export function getDatePartsIST(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }

  const istDate = `${parts.year}-${parts.month}-${parts.day}`;
  const hourIST = Number(parts.hour === '24' ? '0' : parts.hour);
  return { istDate, hourIST };
}

export function addDaysToDateStr(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getDayOfWeekFromDateStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
}

export function scheduleTasksOnFreeDays({ rawTasks, freeDays, minutesPerDay, startDate }) {
  const allowedDays = new Set(
    (Array.isArray(freeDays) && freeDays.length > 0 ? freeDays : [1, 2, 3, 4, 5]).map(Number)
  );

  const usedMinutesByDate = new Map();
  let dayOffset = 0;

  return rawTasks.map((task) => {
    const mins = Math.min(Math.max(Number(task.estimatedMinutes) || 20, 10), minutesPerDay);

    while (dayOffset < 120) {
      const candidateDate = addDaysToDateStr(startDate, dayOffset);
      const dow = getDayOfWeekFromDateStr(candidateDate);

      if (!allowedDays.has(dow)) {
        dayOffset += 1;
        continue;
      }

      const used = usedMinutesByDate.get(candidateDate) || 0;
      if (used + mins <= minutesPerDay || used === 0) {
        usedMinutesByDate.set(candidateDate, used + mins);
        return {
          title: task.title,
          doneWhen: task.doneWhen,
          estimatedMinutes: mins,
          scheduledDate: candidateDate,
        };
      }

      dayOffset += 1;
    }

    return {
      title: task.title,
      doneWhen: task.doneWhen,
      estimatedMinutes: mins,
      scheduledDate: startDate,
    };
  });
}

export function suggestRescheduleDate({ taskMinutes, existingTasks, freeDays, todayIST }) {
  const allowedDays = new Set(
    (Array.isArray(freeDays) && freeDays.length > 0 ? freeDays : [1, 2, 3, 4, 5]).map(Number)
  );

  const pendingMinutesByDate = new Map();
  for (const t of existingTasks) {
    if (t.status === 'pending' && t.scheduled_date >= todayIST) {
      pendingMinutesByDate.set(
        t.scheduled_date,
        (pendingMinutesByDate.get(t.scheduled_date) || 0) + (t.estimated_minutes || 20)
      );
    }
  }

  for (let offset = 0; offset < 60; offset += 1) {
    const candidate = addDaysToDateStr(todayIST, offset);
    if (!allowedDays.has(getDayOfWeekFromDateStr(candidate))) continue;

    const used = pendingMinutesByDate.get(candidate) || 0;
    if (used === 0 || used + taskMinutes <= 90) {
      return candidate;
    }
  }

  return todayIST;
}

export function computeHeatmapAndStreak({ tasks, freeDays, todayIST }) {
  const countsByDate = new Map();

  for (const t of tasks) {
    if (t.status === 'done' && t.completed_at) {
      const { istDate } = getDatePartsIST(new Date(t.completed_at));
      countsByDate.set(istDate, (countsByDate.get(istDate) || 0) + 1);
    }
  }

  const days = [];
  for (let i = 83; i >= 0; i -= 1) {
    const date = addDaysToDateStr(todayIST, -i);
    days.push({
      date,
      count: countsByDate.get(date) || 0,
    });
  }

  const activeDaysSet = new Set(
    (Array.isArray(freeDays) && freeDays.length > 0 ? freeDays : [1, 2, 3, 4, 5]).map(Number)
  );

  let streak = 0;
  for (let offset = 0; offset < 84; offset += 1) {
    const date = addDaysToDateStr(todayIST, -offset);
    const count = countsByDate.get(date) || 0;
    const isRestDay = !activeDaysSet.has(getDayOfWeekFromDateStr(date));

    if (count > 0) {
      streak += 1;
    } else if (offset === 0) {
      // Today hasn't ended yet; don't break streak if today has 0 so far.
      continue;
    } else if (isRestDay) {
      // Rest days do not break the streak.
      continue;
    } else {
      break;
    }
  }

  return { heatmapDays: days, streak };
}

export async function generateSmallTasksFromImprovement({
  owner,
  repo,
  improvement,
  minutesPerDay,
}) {
  if (!improvement || !improvement.problem || !improvement.file) {
    throw new AppError('Select a valid improvement to plan tasks.', 400);
  }

  const systemInstruction = [
    'You are a practical engineering study coach.',
    'Break one code improvement into 3 to 5 small, concrete daily tasks.',
    'Each task must fit within the student daily minute budget and include a clear "doneWhen" check.',
  ].join(' ');

  const userPrompt = `Break this improvement for ${owner}/${repo} into 3 to 5 small tasks.

Return ONLY valid JSON:
{
  "tasks": [
    {
      "title": "Short action-oriented task title",
      "doneWhen": "Clear observable condition proving the task is finished",
      "estimatedMinutes": 20
    }
  ]
}

Rules:
- 3 to 5 tasks total.
- Each "estimatedMinutes" must be between 10 and ${minutesPerDay}.
- Every task must have a concrete "doneWhen" line.

Improvement problem: ${improvement.problem}
Target file: ${improvement.file}
Why it matters: ${improvement.whyItMatters || ''}
Steps: ${JSON.stringify(improvement.steps || [])}`;

  const { data } = await callGroqJson({ systemInstruction, userPrompt, temperature: 0.2, task: 'planner' });

  if (!data || !Array.isArray(data.tasks) || data.tasks.length < 2) {
    throw new AppError('AI did not return valid tasks. Please try again.', 502);
  }

  return data.tasks.slice(0, 6).map((t) => {
    const title = typeof t?.title === 'string' ? t.title.trim() : '';
    const doneWhen = typeof t?.doneWhen === 'string' ? t.doneWhen.trim() : '';
    if (!title || !doneWhen) {
      throw new AppError('AI returned a task missing title or doneWhen. Please try again.', 502);
    }
    return {
      title,
      doneWhen,
      estimatedMinutes: Math.min(
        Math.max(Number(t.estimatedMinutes) || 20, 10),
        minutesPerDay
      ),
    };
  });
}
