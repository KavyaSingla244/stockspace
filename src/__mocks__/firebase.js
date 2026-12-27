// Manual mock for src/firebase.js
//
// Jest auto-loads this file whenever a test calls jest.mock('../firebase')
// (or '../../firebase', etc. — the relative path doesn't matter, Jest
// matches on the real module being mocked). This keeps every test file
// from having to hand-roll its own firebase.js mock and guarantees every
// export the real file has is accounted for here.
//
// IMPORTANT: if you add a new export to src/firebase.js (e.g. another
// auth provider), add it here too, or any test mocking this module will
// get `undefined` for that export instead of a real failure pointing here.

export const app = {};
export const db = {};

export const auth = {
  currentUser: null,
};

export const googleProvider = { providerId: 'google.com' };
export const githubProvider = { providerId: 'github.com' };