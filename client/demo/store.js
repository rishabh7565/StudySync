// This module is bundled only for the standalone demo. There is no network database.
import { aggregate, find } from 'mingo';

export const storageKey = 'studysync.sample.v1';
const defaults = {
  Task: {
    status: 'pending',
    missedCount: 0,
    completedAt: null,
    priority: 'medium',
    type: 'chapter',
  },
  Topic: { completed: false, order: 0, moduleName: 'General' },
  Schedule: { days: 7 },
  Assignment: { status: 'pending' },
  Note: { tags: [], pinned: false },
};
const references = { taskId: 'Task', subjectId: 'Subject', topicId: 'Topic' };
const id = () => crypto.randomUUID().replaceAll('-', '').slice(0, 24);
export const student = {
  _id: '000000000000000000000001',
  name: 'Aarav Sharma',
  email: 'demo@example.invalid',
  semester: 'Semester 4 · B.Tech CSE',
  university: 'Demo Engineering College',
};
const blank = () => ({ profile: { ...student } });
const decode = (s) =>
  JSON.parse(s, (key, value) =>
    typeof value === 'string' &&
    /^(createdAt|updatedAt|completedAt|dueDate|targetDate|examDate|startedAt|endedAt|generatedAt)$/.test(
      key
    )
      ? new Date(value)
      : value
  );
let db = blank();
export const profile = () => db.profile;
export function read() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    db = blank();
    return false;
  }
  db = decode(raw);
  return true;
}
export const write = () => localStorage.setItem(storageKey, JSON.stringify(db));
const rows = (name) => (db[name] ??= []);
const plain = (row) => Object.fromEntries(Object.entries(row));
const methods = (row, helpers) => {
  for (const [key, value] of Object.entries(helpers)) {
    Object.defineProperty(row, key, {
      value,
      configurable: true,
      enumerable: false,
    });
  }
  return row;
};

function document(name, row) {
  function normalize() {
    if (name === 'Subject') {
      row.modules ??= [];
      for (const mod of row.modules) {
        mod._id ??= id();
        methods(mod, {
          deleteOne: () => row.modules.splice(row.modules.indexOf(mod), 1),
        });
      }
      methods(row.modules, {
        id: (key) => row.modules.find((m) => m._id === key),
      });
    }
    if (name === 'Schedule') {
      for (const slot of row.slots) methods(slot, { toObject: () => plain(slot) });
    }
  }
  normalize();
  return methods(row, {
    toObject: () => plain(row),
    toJSON: () => plain(row),
    save() {
      normalize();
      row.updatedAt = new Date();
      const i = rows(name).findIndex((x) => x._id === row._id);
      if (i < 0) rows(name).push(row);
      else rows(name)[i] = row;
      return row;
    },
    deleteOne() {
      db[name] = rows(name).filter((x) => x._id !== row._id);
    },
  });
}

// Run the queries used by the existing controllers against a per-browser snapshot.
export function model(name) {
  const matching = (filter) => find(rows(name), filter);
  function query(filter, single) {
    const cursor = matching(filter);
    const fields = [];
    let lean = false;
    return {
      select() {
        return this;
      },
      populate(field) {
        fields.push(field);
        return this;
      },
      sort(order) {
        cursor.sort(order);
        return this;
      },
      limit(n) {
        cursor.limit(n);
        return this;
      },
      lean() {
        lean = true;
        return this;
      },
      then(resolve, reject) {
        try {
          const results = cursor.all().map((source) => {
            const row = structuredClone(source);
            for (const field of fields) {
              row[field] = rows(references[field]).find((v) => v._id === row[field]) ?? null;
            }
            return lean ? row : document(name, row);
          });
          resolve(single ? (results[0] ?? null) : results);
        } catch (e) {
          reject(e);
        }
      },
    };
  }
  const create = (input) =>
    document(name, {
      _id: id(),
      createdAt: new Date(),
      ...structuredClone(defaults[name] ?? {}),
      ...input,
    }).save();
  return {
    create,
    insertMany: (list) => list.map(create),
    find: (q) => query(q, false),
    findOne: (q) => query(q, true),
    findById: (_id) => query({ _id }, true),
    countDocuments: (q) => matching(q).all().length,
    aggregate: (pipeline) => aggregate(rows(name), pipeline),
    async findOneAndDelete(q) {
      const doc = await query(q, true);
      doc?.deleteOne();
      return doc;
    },
    async findOneAndUpdate(q, change, options) {
      const doc = await query(q, true);
      if (!doc)
        return options?.upsert ? create({ ...q, ...change.$setOnInsert, ...change.$set }) : null;
      Object.assign(doc, change.$set);
      for (const [key, n] of Object.entries(change.$inc ?? {})) doc[key] = (doc[key] ?? 0) + n;
      return doc.save();
    },
    async updateMany(q, change) {
      for (const doc of await query(q, false)) Object.assign(doc, change.$set).save();
    },
    deleteMany(q) {
      const ids = new Set(
        matching(q)
          .all()
          .map((row) => row._id)
      );
      db[name] = rows(name).filter((row) => !ids.has(row._id));
    },
  };
}
