/**
 * Two-user ownership + security test. Run with the server already started:
 *   npm start            (terminal 1)
 *   npm run test:security (terminal 2)
 * Uses BASE_URL (default http://localhost:5000). Prints PASS/FAIL per check.
 * Tip: raise AUTH_RATE_LIMIT_MAX (e.g. 100) in .env before running, then lower it
 * again to demonstrate the 429 with the final rate-limit check at the bottom.
 */
const BASE = process.env.BASE_URL || 'http://localhost:5000';
const suffix = Date.now().toString().slice(-6);
let failed = 0;

async function call(method, path, { body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  return { status: res.status, json };
}

function check(name, actual, expected) {
  const ok = actual === expected;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (expected ${expected}, got ${actual})`);
}

const emp = (n) => ({
  first_name: `First${n}`, last_name: `Last${n}`, email: `emp${n}.${suffix}@example.com`,
  position: 'Developer', salary: 65000 + n, date_of_joining: '2024-01-15', department: 'Engineering'
});

(async () => {
  const pw = 'Passw0rd!';
  const A = { username: `userA_${suffix}`, email: `a_${suffix}@example.com`, password: pw };
  const B = { username: `userB_${suffix}`, email: `b_${suffix}@example.com`, password: pw };

  check('health check', (await call('GET', '/health')).status, 200);
  check('signup A', (await call('POST', '/api/v1/user/signup', { body: A })).status, 201);
  check('signup B', (await call('POST', '/api/v1/user/signup', { body: B })).status, 201);
  check('duplicate username -> 409', (await call('POST', '/api/v1/user/signup', { body: { ...A, email: `x_${suffix}@example.com` } })).status, 409);
  check('duplicate email -> 409', (await call('POST', '/api/v1/user/signup', { body: { ...A, username: `x_${suffix}` } })).status, 409);

  const la = await call('POST', '/api/v1/user/login', { body: { username: A.username, password: pw } });
  const lb = await call('POST', '/api/v1/user/login', { body: { email: B.email, password: pw } });
  check('login A (username)', la.status, 200);
  check('login B (email)', lb.status, 200);
  check('login wrong password -> 401', (await call('POST', '/api/v1/user/login', { body: { username: A.username, password: 'Wrong1!x' } })).status, 401);
  const tA = la.json.token, tB = lb.json.token;
  check('password hash not returned', 'password' in (la.json.user || {}), false);

  check('no JWT -> 401', (await call('GET', '/api/v1/emp/employees')).status, 401);
  check('invalid JWT -> 401', (await call('GET', '/api/v1/emp/employees', { token: 'abc.def.ghi' })).status, 401);

  const a1 = await call('POST', '/api/v1/emp/employees', { token: tA, body: emp(1) });
  const a2 = await call('POST', '/api/v1/emp/employees', { token: tA, body: emp(2) });
  const b1 = await call('POST', '/api/v1/emp/employees', { token: tB, body: emp(3) });
  const b2 = await call('POST', '/api/v1/emp/employees', { token: tB, body: emp(4) });
  check('A creates employee 1', a1.status, 201);
  check('A creates employee 2', a2.status, 201);
  check('B creates employee 3', b1.status, 201);
  check('B creates employee 4', b2.status, 201);
  check('invalid salary -> 400', (await call('POST', '/api/v1/emp/employees', { token: tA, body: { ...emp(9), salary: -5 } })).status, 400);
  check('invalid date -> 400', (await call('POST', '/api/v1/emp/employees', { token: tA, body: { ...emp(9), date_of_joining: 'nope' } })).status, 400);
  check('invalid email -> 400', (await call('POST', '/api/v1/emp/employees', { token: tA, body: { ...emp(9), email: 'bad' } })).status, 400);

  const eA1 = a1.json.employee._id, eB1 = b1.json.employee._id;
  const listA = await call('GET', '/api/v1/emp/employees', { token: tA });
  check('A lists only own (2)', listA.json.count, 2);
  check('A list excludes B employees', listA.json.employees.some((e) => e._id === eB1), false);

  check('A gets own employee', (await call('GET', `/api/v1/emp/employees/${eA1}`, { token: tA })).status, 200);
  check('A updates own employee', (await call('PUT', `/api/v1/emp/employees/${eA1}`, { token: tA, body: { salary: 99000 } })).status, 200);

  // Cross-user attempts
  check("A GET B's employee -> 403", (await call('GET', `/api/v1/emp/employees/${eB1}`, { token: tA })).status, 403);
  check("A PUT B's employee -> 403", (await call('PUT', `/api/v1/emp/employees/${eB1}`, { token: tA, body: { salary: 1 } })).status, 403);
  check("A DELETE B's employee -> 403", (await call('DELETE', `/api/v1/emp/employees?eid=${eB1}`, { token: tA })).status, 403);
  check("B GET A's employee -> 403", (await call('GET', `/api/v1/emp/employees/${eA1}`, { token: tB })).status, 403);
  check("B PUT A's employee -> 403", (await call('PUT', `/api/v1/emp/employees/${eA1}`, { token: tB, body: { salary: 1 } })).status, 403);
  check("B DELETE A's employee -> 403", (await call('DELETE', `/api/v1/emp/employees?eid=${eA1}`, { token: tB })).status, 403);

  const stillThere = await call('GET', `/api/v1/emp/employees/${eB1}`, { token: tB });
  check("B's employee unchanged by A's attempts", stillThere.json.employee.salary, 65003);

  check('client-supplied owner ignored', (await call('POST', '/api/v1/emp/employees', { token: tA, body: { ...emp(7), user: b1.json.employee.user } })).json.employee.user, a1.json.employee.user);
  check('invalid ObjectId -> 400', (await call('GET', '/api/v1/emp/employees/123', { token: tA })).status, 400);
  check('non-existent employee -> 404', (await call('GET', '/api/v1/emp/employees/64b7f0f0f0f0f0f0f0f0f0f0', { token: tA })).status, 404);

  check('A deletes own employee -> 204', (await call('DELETE', `/api/v1/emp/employees?eid=${eA1}`, { token: tA })).status, 204);
  check('deleted employee -> 404', (await call('GET', `/api/v1/emp/employees/${eA1}`, { token: tA })).status, 404);
  check('B deletes own employee -> 204', (await call('DELETE', `/api/v1/emp/employees?eid=${eB1}`, { token: tB })).status, 204);

  // Rate limit: hammer login until 429 (or give up after 200 tries)
  let got429 = false;
  for (let i = 0; i < 200 && !got429; i++) {
    const r = await call('POST', '/api/v1/user/login', { body: { username: 'nobody', password: 'Wrong1!x' } });
    if (r.status === 429) { got429 = true; console.log(`      429 reached after ${i + 1} extra login attempts`); }
  }
  check('rate limiter returns 429', got429, true);

  console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})();
