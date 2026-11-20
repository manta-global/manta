// Setup PouchDB
import PouchDB from 'pouchdb-browser';
import { omit } from 'lodash';

// Keep the 'idb' adapter: existing user data was written by it.
// The newer 'indexeddb' adapter cannot read these databases.
const contactsDB = new PouchDB('contacts', { adapter: 'idb' });
const invoicesDB = new PouchDB('invoices', { adapter: 'idb' });
const itemsDB = new PouchDB('items', { adapter: 'idb' });
const recurringDB = new PouchDB('recurring', { adapter: 'idb' });

// Handle Data Migration
async function runMigration(db, version, migrations) {
  const migrationsToRun = Object.keys(migrations)
    .filter(k => k > version)
    .sort();
  if (!migrationsToRun.length) return;

  const results = await db.allDocs({
    include_docs: true,
    attachments: true,
  });
  const resultsDocs = results.rows
    .map(row => row.doc)
    .map(doc => migrationsToRun.reduce((prev, k) => migrations[k](prev), doc));
  const writes = await Promise.allSettled(
    resultsDocs.map(async doc => db.put(doc))
  );
  const failed = writes.find(result => result.status === 'rejected');
  if (failed) throw failed.reason;
  return migrationsToRun[migrationsToRun.length - 1];
}

// Run migration for InvoicesDB
const invoicesVersion = localStorage.invoicesVersion || 0;

const invoicesMigrations = {
  1: doc => {
    // Don't touch newly created docs
    if (doc.status) return doc;
    // Update current doc
    const newDoc = Object.assign({}, doc, {
      // Set default status as 'pending'
      status: 'pending',
      // Update Tax information
      tax: {
        tin: '123-456-789',
        method: 'default',
        // Get the tax amount from 'vat' key
        amount: doc.vat,
      },
    });
    // Omit the 'vat' key
    return omit(newDoc, ['vat']);
  },

  2: doc => {
    if (
      !doc.currency ||
      ['placement', 'separator', 'fraction'].some(key =>
        Object.hasOwn(doc.currency, key)
      )
    )
      return doc;
    // Update current doc currency setting
    const newDoc = Object.assign({}, doc, {
      currency: {
        code: doc.currency.code,
        placement: 'before',
        separator: 'commaDot',
        fraction: 2,
      },
    });
    return newDoc;
  },

  3: doc => {
    if (
      doc.dueDate == null ||
      doc.dueDate === '' ||
      (typeof doc.dueDate === 'object' &&
        ['useCustom', 'selectedDate', 'paymentTerm'].some(key =>
          Object.hasOwn(doc.dueDate, key)
        ))
    ) {
      return doc;
    }
    return Object.assign({}, doc, {
      dueDate: {
        selectedDate: doc.dueDate,
        useCustom: true,
      },
    });
  },

  4: doc => {
    if (
      !doc.configs?.accentColor ||
      typeof doc.configs.accentColor !== 'object'
    )
      return doc;
    const { configs } = doc;
    const { accentColor } = configs;
    const migratedConfigs = Object.assign({}, configs, {
      accentColor: accentColor.color,
      customAccentColor: accentColor.useCustom,
    });
    return Object.assign({}, doc, {
      configs: migratedConfigs,
    });
  },
};

const invoicesReady = runMigration(
  invoicesDB,
  invoicesVersion,
  invoicesMigrations
).then(latestVersion => {
  if (latestVersion) localStorage.invoicesVersion = latestVersion;
  return invoicesDB;
});
// Observe startup failure without replacing the rejected readiness promise.
invoicesReady.catch(() => {});

// Set DB via dbName
const setDB = dbName =>
  new Promise((resolve, reject) => {
    if (dbName === 'contacts') {
      resolve(contactsDB);
      return;
    }
    if (dbName === 'items') {
      resolve(itemsDB);
      return;
    }
    if (dbName === 'recurring') {
      resolve(recurringDB);
      return;
    }
    if (dbName === 'invoices') {
      resolve(invoicesReady);
      return;
    }
    reject(new Error(`Unknown database: ${dbName}`));
  });

// Get All Document
const getAllDocs = dbName =>
  new Promise((resolve, reject) => {
    setDB(dbName)
      .then(db =>
        db.allDocs({
          include_docs: true,
          attachments: true,
        })
      )
      .then(results => {
        const resultsDocs = results.rows.map(row => row.doc);
        resolve(resultsDocs);
      })
      .catch(err => reject(err));
  });

// Get a Single Document
const getSingleDoc = (dbName, docID) =>
  new Promise((resolve, reject) => {
    setDB(dbName)
      .then(db => db.get(docID))
      .then(result => {
        resolve(result);
      })
      .catch(err => reject(err));
  });

// Save a Document
const saveDoc = (dbName, doc) => setDB(dbName).then(db => db.put(doc));

// Delete A Document
const deleteDoc = (dbName, doc) =>
  setDB(dbName)
    .then(db => db.get(doc).then(record => db.remove(record)))
    .then(result => ({ ok: result.ok, id: result.id }));

// Update A Document
const updateDoc = (dbName, updatedDoc) =>
  setDB(dbName).then(db => db.put(updatedDoc));

const removeDocs = (dbName, ids) =>
  setDB(dbName).then(async db => {
    const removed = [];
    const failed = [];
    for (const id of ids) {
      try {
        const doc = await db.get(id, { attachments: true });
        await db.remove(doc);
        const { _rev, ...snapshot } = doc;
        removed.push(snapshot);
      } catch (err) {
        failed.push(id);
      }
    }
    return { succeeded: removed.map(doc => doc._id), removed, failed };
  });

const restoreDocs = (dbName, docs) =>
  setDB(dbName).then(async db => {
    const restored = [];
    const failed = [];
    for (const doc of docs) {
      const { _rev, ...clean } = doc;
      try {
        await db.put(clean);
        restored.push(doc._id);
      } catch (err) {
        failed.push({
          id: doc._id,
          status: err.status,
          message: err.message,
        });
      }
    }
    if (failed.length) {
      throw Object.assign(new Error('partial-restore'), {
        restored,
        failed,
      });
    }
    return { succeeded: restored, failed };
  });

const updateDocs = (dbName, docs) =>
  setDB(dbName).then(async db => {
    const succeeded = [];
    const written = [];
    const failed = [];
    for (const doc of docs) {
      try {
        const body = { ...doc };
        const result = await db.put(doc);
        succeeded.push(result.id);
        written.push({ ...body, _id: result.id, _rev: result.rev });
      } catch (error) {
        failed.push({
          id: doc._id,
          status: error.status,
          message: error.message,
        });
      }
    }
    if (failed.length) {
      throw Object.assign(new Error('partial-update'), {
        succeeded,
        failed,
        written,
      });
    }
    return { succeeded, failed };
  });

const bulkSaveDocs = (dbName, docs) =>
  setDB(dbName)
    .then(db => db.bulkDocs(docs))
    .then(results => ({
      succeeded: results.filter(r => r.ok).map(r => r.id),
      failed: results.filter(r => r.error),
    }));

export {
  getAllDocs,
  getSingleDoc,
  deleteDoc,
  saveDoc,
  updateDoc,
  removeDocs,
  restoreDocs,
  updateDocs,
  bulkSaveDocs,
};
