import { createClient } from '@supabase/supabase-js';

let client = null;

export function getSupabase() {
  if (client) return client;
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client = createClient(url, key);
  return client;
}

export function usernameToEmail(username) {
  return `${String(username).trim().toLowerCase()}@ludan.local`;
}

function validateUsername(name) {
  const n = String(name || '').trim();
  if (!n) throw new Error('用户名不能为空');
  if (n.length > 16) throw new Error('用户名最多 16 个字符');
  if (!/^[a-zA-Z0-9_\-\u4e00-\u9fa5]+$/.test(n)) {
    throw new Error('用户名只能包含字母、数字、下划线、短横线和中文');
  }
  return n;
}

function validateEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return '';
  if (e.length > 120) throw new Error('邮箱过长');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('邮箱格式不正确');
  return e;
}

function loginEmailFor(username, contactEmail) {
  return contactEmail ? contactEmail : usernameToEmail(username);
}

function mapEmailError(err, fallbackMsg = '用户名已被占用') {
  const msg = String(err?.message || '');
  if (/already registered|already exists|user already exists/i.test(msg)) {
    return new Error(fallbackMsg);
  }
  return err;
}

export async function signUp(username, password, contactEmail) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const name = validateUsername(username);
  const email = validateEmail(contactEmail);
  if (String(password || '').length < 6) throw new Error('密码至少 6 位');

  const loginEmail = loginEmailFor(name, email);
  const meta = { username: name, contact_email: email };

  const { data: res, error } = await supa.auth.signUp({
    email: loginEmail,
    password,
    options: { data: meta }
  });

  if (error) {
    throw mapEmailError(error, email ? '邮箱或用户名已被占用' : '用户名已被占用');
  }
  return res;
}

export async function signIn(identifier, password) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const raw = String(identifier || '').trim();
  if (!raw) throw new Error('请输入用户名或邮箱');

  let loginEmail = null;

  if (raw.toLowerCase().endsWith('@ludan.local')) {
    loginEmail = raw.toLowerCase();
  } else {
    const { data: resolved, error: rpcErr } = await supa.rpc('resolve_login_email', {
      p_identifier: raw
    });
    if (!rpcErr && resolved) {
      loginEmail = resolved;
    } else if (!raw.includes('@')) {
      loginEmail = usernameToEmail(raw);
    } else {
      throw new Error('用户名或密码错误');
    }
  }

  const { data, error } = await supa.auth.signInWithPassword({
    email: loginEmail,
    password
  });
  if (error) {
    if (/invalid login credentials/i.test(error.message)) {
      throw new Error('用户名或密码错误');
    }
    throw error;
  }

  // 旧账号迁移：有 contact_email 但登录邮箱还是 @ludan.local 时，切到自定义邮箱
  const signedUser = data?.user;
  const contactEmail = validateEmail(signedUser?.user_metadata?.contact_email || '');
  const currentEmail = String(signedUser?.email || '').toLowerCase();
  if (contactEmail && currentEmail.endsWith('@ludan.local') && currentEmail !== contactEmail) {
    try {
      await supa.auth.updateUser({
        email: contactEmail,
        data: { ...signedUser.user_metadata, contact_email: contactEmail }
      });
    } catch (e) {
      console.warn('旧账号邮箱迁移失败', e);
    }
  }

  return data;
}

export async function signOut() {
  const supa = getSupabase();
  if (!supa) return;
  await supa.auth.signOut();
}

export async function getCurrentUser() {
  const supa = getSupabase();
  if (!supa) return null;
  const { data: { session } } = await supa.auth.getSession();
  const user = session?.user || null;
  if (user?.is_anonymous) return null;
  return user;
}

export async function getCurrentUsername() {
  const user = await getCurrentUser();
  return user?.user_metadata?.username || null;
}

export async function getCurrentProfile() {
  const user = await getCurrentUser();
  if (!user) return null;
  return {
    username: user.user_metadata?.username || '',
    contactEmail: user.user_metadata?.contact_email || ''
  };
}

export async function updateUsername(newName) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const user = await getCurrentUser();
  if (!user) throw new Error('请先登录');

  const name = validateUsername(newName);
  const contactEmail = validateEmail(user.user_metadata?.contact_email || '');
  const nextLoginEmail = loginEmailFor(name, contactEmail);

  const { data, error } = await supa.auth.updateUser({
    email: nextLoginEmail,
    data: { ...user.user_metadata, username: name, contact_email: contactEmail }
  });
  if (error) {
    throw mapEmailError(error, contactEmail ? '邮箱或用户名已被占用' : '用户名已被占用');
  }

  const updated = data?.user || (await getCurrentUser());
  if (updated) {
    await supa.from('high_scores').update({ username: name }).eq('user_id', updated.id);
  }
  return name;
}

export async function updateContactEmail(contactEmail) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const user = await getCurrentUser();
  if (!user) throw new Error('请先登录');

  const email = validateEmail(contactEmail);
  const username = user.user_metadata?.username || '';
  const nextLoginEmail = loginEmailFor(username, email);

  const { error } = await supa.auth.updateUser({
    email: nextLoginEmail,
    data: { ...user.user_metadata, contact_email: email }
  });
  if (error) {
    throw mapEmailError(error, '邮箱已被占用');
  }
  return email;
}

export async function loadScore(gameSlug) {
  const supa = getSupabase();
  const user = await getCurrentUser();
  if (!supa || !user) return null;
  const { data, error } = await supa
    .from('high_scores')
    .select('score')
    .eq('user_id', user.id)
    .eq('game_slug', gameSlug)
    .maybeSingle();
  if (error) return null;
  return data?.score ?? 0;
}

export async function saveScore(gameSlug, score) {
  if (import.meta.env.DEV) {
    console.debug('[dev] 跳过上传分数', gameSlug, score);
    return false;
  }
  const supa = getSupabase();
  const user = await getCurrentUser();
  if (!supa || !user) return false;
  const value = Math.max(0, Math.min(1000000, Math.floor(Number(score) || 0)));
  const username = user.user_metadata?.username || '匿名玩家';
  const { error } = await supa.from('high_scores').upsert({
    user_id: user.id,
    username,
    game_slug: gameSlug,
    score: value,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,game_slug' });
  return !error;
}

export async function isAdmin() {
  const supa = getSupabase();
  if (!supa) return false;
  const { data, error } = await supa.rpc('is_admin');
  if (error) return false;
  return Boolean(data);
}

export async function adminListUsers() {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const { data, error } = await supa.rpc('admin_list_users');
  if (error) throw error;
  return data || [];
}

export async function adminListScores() {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const { data, error } = await supa.rpc('admin_list_scores');
  if (error) throw error;
  return data || [];
}

export async function adminDeleteUser(userId) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const { error } = await supa.rpc('admin_delete_user', { target_id: userId });
  if (error) throw error;
}

export async function adminDeleteScore(scoreId) {
  const supa = getSupabase();
  if (!supa) throw new Error('Supabase 未配置');
  const { error } = await supa.rpc('admin_delete_score', { target_score_id: scoreId });
  if (error) throw error;
}
