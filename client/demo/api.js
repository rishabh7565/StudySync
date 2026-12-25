// Local-only transport. Only study data handlers are included. No network or login.
import { read, write, profile, storageKey } from './store.js';
import { seed } from './sample.js';
import * as subjects from '../../server/controllers/subjectController.js';
import * as tasks from '../../server/controllers/taskController.js';
import * as sessions from '../../server/controllers/sessionController.js';
import * as schedules from '../../server/controllers/scheduleController.js';
import * as prefs from '../../server/controllers/preferenceController.js';
import * as reports from '../../server/controllers/analyticsController.js';
import * as exams from '../../server/controllers/examController.js';
import * as assignments from '../../server/controllers/assignmentController.js';
import * as notes from '../../server/controllers/noteController.js';
import { getDashboard } from '../../server/controllers/dashboardController.js';
import * as subjectRules from '../../server/validators/subjectValidators.js';
import * as taskRules from '../../server/validators/taskValidators.js';
import * as trackerRules from '../../server/validators/trackerValidators.js';
import * as noteRules from '../../server/validators/noteValidators.js';
import * as scheduleRules from '../../server/validators/scheduleValidators.js';
import * as sessionRules from '../../server/validators/sessionValidators.js';
import { updatePreferencesSchema } from '../../server/validators/authValidators.js';
import { reportQuery } from '../../server/validators/analyticsValidators.js';
import Preferences from '../../server/models/UserPreference.js';

const routes = [
  ['get', '/dashboard', getDashboard],
  ['get', '/preferences', prefs.getPreferences],
  ['patch', '/preferences', prefs.updatePreferences, updatePreferencesSchema],
  ['get', '/subjects/:id', subjects.getSubjectById],
  ['post', '/subjects/:id/modules', subjects.addModule, subjectRules.addModuleSchema],
  ['delete', '/subjects/:id/modules/:moduleId', subjects.deleteModule],
  ['post', '/subjects/:id/topics', subjects.addTopic, subjectRules.createTopicSchema],
  ['patch', '/subjects/:id/topics/:topicId', subjects.updateTopic, subjectRules.updateTopicSchema],
  ['delete', '/subjects/:id/topics/:topicId', subjects.deleteTopic],
  ['post', '/tasks/:id/miss', tasks.markTaskMissed],
  ['get', '/schedules', schedules.getSchedule],
  ['post', '/schedules/generate', schedules.generateSchedule, scheduleRules.generateScheduleSchema],
  [
    'post',
    '/schedules/reschedule',
    schedules.rescheduleMissedSlots,
    scheduleRules.rescheduleSchema,
  ],
  [
    'patch',
    '/schedules/:weekStartDate/slots/:slotId',
    schedules.updateScheduleSlot,
    scheduleRules.updateSlotSchema,
  ],
  ['get', '/sessions', sessions.listSessions, null, sessionRules.listSessionsSchema],
  ['post', '/sessions', sessions.createSession, sessionRules.createSessionSchema],
  ['delete', '/sessions/:id', sessions.deleteSession],
  ['get', '/analytics', reports.getAnalytics, null, reportQuery],
  ['get', '/analytics/export/csv', reports.exportStudyCsv, null, reportQuery],
];
for (const [name, handlers, rules] of [
  ['Subject', subjects, subjectRules],
  ['Task', tasks, taskRules],
  ['Note', notes, noteRules],
  ['Assignment', assignments, trackerRules],
  ['Exam', exams, trackerRules],
]) {
  const path = '/' + name.toLowerCase() + 's';
  routes.push(
    ['get', path, handlers['list' + name + 's']],
    ['post', path, handlers['create' + name], rules['create' + name + 'Schema']],
    ['patch', path + '/:id', handlers['update' + name], rules['update' + name + 'Schema']],
    ['delete', path + '/:id', handlers['delete' + name]]
  );
}
function validate(schema, input) {
  if (!schema) return input;
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  return result.data;
}
async function run(method, path, input) {
  if (!read()) {
    await seed();
    write();
  }
  const user = profile();
  if (path === '/auth/me') {
    const preferences = await Preferences.findOne({ userId: user._id });
    return { data: { data: { user, preferences } } };
  }
  const pieces = path.split('/');
  for (const [verb, pattern, controller, bodyRule, queryRule] of routes) {
    const parts = pattern.split('/');
    if (verb !== method || pieces.length !== parts.length) continue;
    if (!parts.every((part, i) => part.startsWith(':') || part === pieces[i])) continue;
    const params = {};
    parts.forEach((part, i) => {
      if (part.startsWith(':')) params[part.slice(1)] = pieces[i];
    });
    const query = Object.fromEntries(
      Object.entries(input?.params ?? {})
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, String(v)])
    );
    const request = {
      user,
      params,
      body: validate(bodyRule, input ?? {}),
      query: validate(queryRule, query),
    };
    const headers = {};
    const data = await new Promise((resolve, reject) => {
      controller(
        request,
        {
          status() {
            return this;
          },
          setHeader(k, v) {
            headers[k.toLowerCase()] = v;
          },
          send: resolve,
          json: resolve,
        },
        reject
      );
    });
    if (method !== 'get') write();
    return { data: JSON.parse(JSON.stringify(data)), headers };
  }
  throw new Error('This action needs the full server edition.');
}
export function setCsrfToken() {}
let queue = Promise.resolve();
function request(method) {
  return (path, input) => {
    const task = queue.then(() =>
      navigator.locks
        ? navigator.locks.request(storageKey, () => run(method, path, input))
        : run(method, path, input)
    );
    queue = task.catch(() => {});
    return task.catch((error) => {
      error.response = { data: { message: error.message } };
      throw error;
    });
  };
}
export default Object.fromEntries(
  ['get', 'post', 'patch', 'delete'].map((method) => [method, request(method)])
);
