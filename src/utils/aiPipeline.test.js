import { generateJsonText } from './gemini';
import { runGatekeeper, runQuickAnalysis, runDeepAnalysis } from './aiPipeline';

jest.mock('../firebase');
jest.mock('./gemini', () => ({
  ...jest.requireActual('./gemini'),
  generateJsonText: jest.fn(),
}));

// Feed the agents scripted replies, in call order.
function replies(...objs) {
  objs.forEach(o => generateJsonText.mockResolvedValueOnce(typeof o === 'string' ? o : JSON.stringify(o)));
}

const filters = { search: '', filterTypes: ['sale'], filterUser: 'All', filterGroups: [], datePreset: 'week', confidence: 'high' };
const args = ['sale,restock', 'day,week,month', 'Asha', 'Grains'];
let n = 0;
const uniq = (q) => `${q} #${++n}`; // the pipeline caches by query text

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(global, 'setTimeout').mockImplementation((fn) => { fn(); return 0; }); // skip retry delay
});
afterEach(() => global.setTimeout.mockRestore());

test('gatekeeper result is cached per query', async () => {
  const q = uniq('sales last week');
  replies({ valid: true, queryType: 'activity_log_filter' });
  expect(await runGatekeeper(q)).toMatchObject({ valid: true, fromCache: false });
  expect(await runGatekeeper(q.toUpperCase())).toMatchObject({ valid: true, fromCache: true });
  expect(generateJsonText).toHaveBeenCalledTimes(1);
});

test('a malformed reply is retried once, then succeeds', async () => {
  replies('not json', { ...filters });
  expect(await runQuickAnalysis(uniq('sales'), ...args)).toMatchObject({ filterTypes: ['sale'], tier: 'quick' });
  expect(generateJsonText).toHaveBeenCalledTimes(2);
});

test('the user\u2019s query reaches the model inside the prompt, with known groups as grounding', async () => {
  replies({ ...filters });
  await runQuickAnalysis(uniq('write-offs in grains'), ...args);
  const prompt = generateJsonText.mock.calls[0][0];
  expect(prompt).toMatch(/Known product groups in this org: Grains/);
  expect(prompt).toMatch(/Query: "write-offs in grains #\d+"/);
});

describe('deep pipeline', () => {
  test('critic feedback triggers a revision that is passed back to the specialist', async () => {
    replies(
      { plan: [{ tool: 'parse_filters', reason: 'log query' }] },   // coordinator
      { ...filters, filterGroups: ['Rice'] },                       // specialist (wrong group)
      { verdict: 'needs_revision', feedback: 'Rice is not a known group' }, // critic
      { ...filters, search: 'Rice' },                               // specialist revision
      { verdict: 'approved', feedback: null },                      // critic
      { verdict: 'approved', warning: null },                       // validator
    );
    const progress = [];
    const res = await runDeepAnalysis(uniq('rice sales'), ...args, p => progress.push(p));

    expect(res).toMatchObject({ search: 'Rice', filterGroups: [], tier: 'deep', apiCallsUsed: 6, warning: null });
    expect(res.agentsRun).toEqual(['coordinator', 'specialist', 'critic', 'specialist-revision-1', 'critic', 'validator']);
    expect(generateJsonText.mock.calls[3][0]).toMatch(/Critic feedback: "Rice is not a known group"/);
    expect(progress.map(p => p.stage)).toContain('validator');
  });

  test('a flagged validation surfaces as a user-facing warning', async () => {
    replies(
      { plan: [{ tool: 'parse_filters' }] },
      { ...filters },
      { verdict: 'approved' },
      { verdict: 'flagged', warning: 'Date range may be wider than intended' },
    );
    const res = await runDeepAnalysis(uniq('sales'), ...args, () => {});
    expect(res.warning).toBe('Date range may be wider than intended');
  });

  test('a failed coordinator falls back to the default plan instead of aborting', async () => {
    generateJsonText.mockRejectedValueOnce(new Error('down')).mockRejectedValueOnce(new Error('down'));
    replies({ ...filters }, { verdict: 'approved' }, { verdict: 'approved' });
    const progress = [];
    const res = await runDeepAnalysis(uniq('sales'), ...args, p => progress.push(p));
    expect(res.filterTypes).toEqual(['sale']);
    expect(progress).toContainEqual(expect.objectContaining({ stage: 'coordinator', status: 'error' }));
  });
});
