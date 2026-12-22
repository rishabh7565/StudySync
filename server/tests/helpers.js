export function extractCookie(setCookieHeaders, name) {
  if (!Array.isArray(setCookieHeaders)) return '';
  const target = setCookieHeaders.find((c) => c.startsWith(`${name}=`));
  if (!target) return '';
  return target.split(';')[0].slice(name.length + 1);
}

export async function registerAndLogin(agent, overrides = {}) {
  const payload = {
    name: overrides.name || 'Aarav Verma',
    email: overrides.email || `student-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
    password: overrides.password || 'StudySync123',
    university: overrides.university || 'National Institute of Engineering',
    semester: overrides.semester || 'Semester 4',
  };

  const res = await agent.post('/api/auth/register').send(payload);
  const csrfToken = res.body?.data?.csrfToken || extractCookie(res.headers['set-cookie'], 'studysync_csrf');
  return { res, csrfToken, payload };
}
