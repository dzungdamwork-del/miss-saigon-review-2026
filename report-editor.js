(() => {
  'use strict';

  const repository = 'dzungdamwork-del/miss-saigon-review-2026';
  const ownerId = 365830552;
  const file = '/repos/' + repository + '/contents/index.html';
  const login = document.querySelector('#report-editor-login');
  const edit = document.querySelector('#report-editor-block');
  const fields = document.querySelector('#report-editor-fields');
  const status = document.querySelector('#report-editor-status');
  const unlock = document.querySelector('#report-editor-unlock');
  const publish = document.querySelector('#report-editor-publish');
  const lock = document.querySelector('#report-editor-lock');
  const password = document.querySelector('#report-editor-token');
  const authStatus = document.querySelector('#report-editor-auth-status');
  const confirm = document.querySelector('#report-editor-confirm');
  const roots = { header: 'header.hero', main: 'main.report' };
  const editable = 'h1,h2,h3,h4,h5,h6,p,li,td,th,caption,figcaption,dt,dd,summary';
  const excluded = 'script,style,svg,template,[aria-hidden="true"],[hidden],#report-editor,button,input,select,textarea,output,[role="slider"]';
  const originals = new Map();
  const changes = new Map();
  const blocks = new Map();
  let token = '';
  let snapshot;
  let selected;
  let pending = false;

  async function github(path, credential, options = {}, accept = 'application/vnd.github+json') {
    const response = await fetch('https://api.github.com' + path, {
      ...options,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
      headers: {
        Accept: accept,
        Authorization: 'Bearer ' + credential,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!response.ok) {
      const error = new Error('GitHub trả mã ' + response.status + '.');
      error.httpStatus = response.status;
      throw error;
    }
    return accept.includes('raw') ? response.text() : response.json();
  }

  function textNodes(block) {
    const walker = block.ownerDocument.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.data.trim() && !node.parentElement.closest(excluded) &&
          node.parentElement.closest(editable) === block
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function candidateBlocks(root) {
    return [...root.querySelectorAll(editable)]
      .filter(block => !block.closest(excluded))
      .map(block => ({ block, nodes: textNodes(block) }))
      .filter(item => item.nodes.length && item.nodes.some(node => /\p{L}/u.test(node.data)));
  }

  function blockKey(item) {
    return JSON.stringify([item.block.localName, item.nodes.map(node => node.data)]);
  }

  function enableEditing(doc) {
    for (const [name, selector] of Object.entries(roots)) {
      const local = candidateBlocks(document.querySelector(selector));
      const reference = candidateBlocks(doc.querySelector(selector));
      const byKey = new Map();
      for (const item of reference) {
        const key = blockKey(item);
        const group = byKey.get(key) ?? [];
        group.push(item);
        byKey.set(key, group);
      }

      // For repeated labels only map by position when both complete text sequences agree.
      const sameOrder = local.length === reference.length &&
        local.every((item, index) => blockKey(item) === blockKey(reference[index]));
      const localCounts = new Map();
      for (const item of local) {
        const key = blockKey(item);
        localCounts.set(key, (localCounts.get(key) ?? 0) + 1);
      }
      for (const [index, item] of local.entries()) {
        const group = byKey.get(blockKey(item));
        const uniqueMatch = group?.length === 1 && localCounts.get(blockKey(item)) === 1;
        const match = sameOrder ? reference[index] : uniqueMatch ? group[0] : undefined;
        if (!match) continue;
        const initial = item.nodes.map(node => node.data);
        blocks.set(item.block, {
          name, active: item.nodes, remote: match.nodes, initial,
        });
        item.block.dataset.reportEditable = '';
        originals.set(item.block, item.block.getAttribute('tabindex'));
        item.block.tabIndex = 0;
      }
    }
  }

  function renderStatus(message) {
    status.textContent = message;
    publish.disabled = pending || changes.size === 0;
    lock.disabled = pending;
  }

  function lockEditor() {
    for (const [block, item] of blocks) {
      item.active.forEach((node,index) => { node.data = item.initial[index]; });
      delete block.dataset.reportEditable;
      delete block.dataset.reportEdited;
      if (originals.get(block) === null) block.removeAttribute('tabindex');
      else block.setAttribute('tabindex', originals.get(block));
    }
    blocks.clear();
    originals.clear();
    changes.clear();
    snapshot = undefined;
    selected = undefined;
    token = '';
    publish.hidden = lock.hidden = true;
    unlock.hidden = false;
    delete document.body.dataset.reportEditing;
    renderStatus('');
  }

  function showBlock(block) {
    const item = blocks.get(block);
    if (!item || pending) return;
    selected = block;
    fields.replaceChildren();
    for (const [index, node] of item.active.entries()) {
      const label = document.createElement('label');
      label.textContent = item.active.length === 1 ? 'Văn bản' : 'Đoạn chữ ' + (index+1);
      const input = document.createElement('textarea');
      input.rows = node.data.length > 150 ? 4 : 2;
      input.maxLength = Math.max(4000, node.data.length);
      input.value = node.data;
      label.append(input);
      fields.append(label);
    }
    edit.showModal();
    fields.querySelector('textarea')?.focus();
  }

  unlock.addEventListener('click', () => {
    authStatus.textContent = '';
    login.showModal();
  });
  login.addEventListener('close', () => { password.value = ''; });
  login.querySelector('form').addEventListener('submit', async event => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault();
    const candidate = password.value.trim();
    password.value = '';
    if (!candidate.startsWith('github_pat_')) {
      authStatus.textContent = 'Nhập fine-grained personal access token của GitHub.';
      return;
    }
    const button = login.querySelector('[value="unlock"]');
    button.disabled = true;
    authStatus.textContent = 'Đang xác minh tài khoản và tải bản mới nhất…';
    try {
      const user = await github('/user', candidate);
      if (user.id !== ownerId) throw new Error('Chỉ tài khoản chủ báo cáo được bật chế độ chỉnh sửa.');
      const meta = await github(file + '?ref=main', candidate, {}, 'application/vnd.github.object+json');
      if (!/^[a-f0-9]{40}$/.test(meta.sha)) throw new Error('Chưa xác định được phiên bản báo cáo trên GitHub.');
      const raw = await github('/repos/' + repository + '/git/blobs/' + meta.sha, candidate, {}, 'application/vnd.github.raw+json');
      if (!login.open) return;
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      if (!Object.values(roots).every(selector => doc.querySelector(selector))) {
        throw new Error('GitHub chưa trả bản HTML hợp lệ của báo cáo.');
      }
      token = candidate;
      snapshot = { sha: meta.sha, raw };
      enableEditing(doc);
      if (!blocks.size) {
        lockEditor();
        throw new Error('Cấu trúc bản đang xem đã thay đổi. Tải lại trang rồi thử lại.');
      }
      document.body.dataset.reportEditing = '';
      publish.hidden = lock.hidden = false;
      unlock.hidden = true;
      renderStatus('Chọn đoạn chữ có viền chấm để sửa.');
      login.close();
      lock.focus();
    } catch (error) {
      authStatus.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  function activate(event) {
    if (!token || event.target.closest('#report-editor,button,input,select,textarea,output')) return;
    const block = event.target.closest('[data-report-editable]');
    if (!block || (event.type === 'keydown' && (event.key !== 'Enter' || event.target !== block))) return;
    event.preventDefault();
    event.stopPropagation();
    showBlock(block);
  }

  document.addEventListener('click', activate, true);
  document.addEventListener('keydown', activate, true);
  edit.querySelector('form').addEventListener('submit', event => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault();
    const item = blocks.get(selected);
    if (!item) return;
    const values = [...fields.querySelectorAll('textarea')].map((input,index) => {
      const original = item.initial[index];
      // Textareas normalize line endings and are plain text.
      return input.value === original.replace(/\r\n?/g, '\n') ? original : input.value;
    });
    const changed = values.some((value,index) => value !== item.initial[index]);
    item.active.forEach((node,index) => { node.data = values[index]; });
    if (changed) changes.set(selected, values);
    else changes.delete(selected);
    selected.toggleAttribute('data-report-edited', changed);
    edit.close();
    selected.focus();
    renderStatus(changes.size ? changes.size + ' đoạn đã sửa, chờ xuất bản.' : 'Chọn đoạn chữ có viền chấm để sửa.');
  });

  lock.addEventListener('click', () => {
    if (!changes.size || window.confirm('Thoát và bỏ các thay đổi chưa xuất bản?')) lockEditor();
  });
  window.addEventListener('beforeunload', event => {
    if (!changes.size) return;
    event.preventDefault();
    event.returnValue = '';
  });

  function encodeUtf8(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (let i=0; i<bytes.length; i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(binary);
  }

  function buildDocument() {
    const scopes = new Map();
    const restore = [];
    try {
      for (const [block, values] of changes) {
        const item = blocks.get(block);
        item.remote.forEach((node,index) => {
          restore.push([node,node.data]);
          node.data = values[index];
        });
        scopes.set(item.name, item.remote[0].ownerDocument.querySelector(roots[item.name]));
      }
      let result = snapshot.raw;
      for (const [tag, root] of scopes) {
        const pattern = new RegExp('<' + tag + '(?=[\\s>])[^>]*>[\\s\\S]*?</' + tag + '>', 'gi');
        if ([...result.matchAll(pattern)].length !== 1) throw new Error('Không xác định được khối HTML để lưu.');
        result = result.replace(pattern, () => root.outerHTML);
      }
      return result;
    } finally {
      for (const [node,value] of restore) node.data = value;
    }
  }

  publish.addEventListener('click', () => {
    if (!changes.size || pending) return;
    confirm.querySelector('p').textContent = 'Đưa ' + changes.size + ' đoạn đã sửa lên báo cáo công khai?';
    confirm.showModal();
  });
  confirm.querySelector('form').addEventListener('submit', async event => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault();
    confirm.close();
    if (pending || !changes.size) return;
    pending = true;
    renderStatus('Đang lưu trên GitHub…');
    try {
      const meta = await github(file + '?ref=main', token, {}, 'application/vnd.github.object+json');
      if (meta.sha !== snapshot.sha) {
        throw new Error('Có bản mới trên GitHub. Các đoạn bạn vừa sửa vẫn hiển thị trong phiên này. Sao lưu nội dung trước khi tải lại và áp dụng lên bản mới.');
      }
      const saved = await github(file, token, {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Edit Miss Saigon report text from the website',
          branch: 'main',
          sha: snapshot.sha,
          content: encodeUtf8(buildDocument()),
        }),
      });
      if (!saved.commit?.sha) throw new Error('Chưa xác nhận được commit trên GitHub.');
      for (const [block, values] of changes) blocks.get(block).initial = values;
      lockEditor();
      renderStatus('Đã lưu trên GitHub. Bản công khai sẽ cập nhật sau khi GitHub Pages triển khai.');
    } catch (error) {
      const denied = [401,403,404].includes(error.httpStatus);
      renderStatus(denied ? 'GitHub từ chối lưu. Kiểm tra hạn token và quyền Contents: Read and write của repo báo cáo.' : error.message);
    } finally {
      pending = false;
      publish.disabled = changes.size === 0;
      lock.disabled = false;
    }
  });
})();
