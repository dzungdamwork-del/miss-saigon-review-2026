const librarySections = [{"id": "i-executive-summary", "label": "I. Executive Summary"}, {"id": "1-bản-chất-tăng-trưởng-năm-2026", "label": "1. Bản chất tăng trưởng năm 2026"}, {"id": "2-mô-hình-đánh-giá-tăng-trưởng", "label": "2. Mô hình đánh giá tăng trưởng"}, {"id": "ii-đánh-giá-6-kênh-kinh-doanh", "label": "II. Đánh giá 6 kênh kinh doanh"}, {"id": "1-channel-performance-matrix", "label": "1. Channel Performance Matrix"}, {"id": "2-video-channel--xây-dựng-năng-lực-nội-dung-tự-chủ", "label": "2. Video Channel – Xây dựng năng lực nội dung tự chủ"}, {"id": "3-live-channel--tăng-hiệu-suất-thay-vì-tăng-thời-lượng", "label": "3. Live Channel – Tăng hiệu suất thay vì tăng thời lượng"}, {"id": "4-video-affiliate--động-lực-tăng-trưởng-chính-nhưng-có-dấu-hiệu-suy-giảm-năng-suất", "label": "4. Video Affiliate – Động lực tăng trưởng chính nhưng có dấu hiệu suy giảm năng suất"}, {"id": "5-live-affiliate--kênh-thử-nghiệm-chưa-phải-growth-engine", "label": "5. Live Affiliate – Kênh thử nghiệm, chưa phải Growth Engine"}, {"id": "6-thẻ-sản-phẩm--điểm-nghẽn-chuyển-đổi-toàn-hệ-sinh-thái", "label": "6. Thẻ sản phẩm nhà bán"}, {"id": "7-ads--từ-khuếch-đại-doanh-thu-sang-tối-ưu-hiệu-quả-đầu-tư", "label": "7. Ads – Từ khuếch đại doanh thu sang tối ưu hiệu quả đầu tư"}, {"id": "iii-đánh-giá-5-trụ-cột-kinh-doanh", "label": "III. Đánh giá 5 trụ cột kinh doanh"}, {"id": "trụ-cột-1-product--chiến-lược-danh-mục-sản-phẩm", "label": "Trụ cột 1. PRODUCT – Chiến lược danh mục sản phẩm"}, {"id": "trụ-cột-2-commercial--chiến-lược-thương-mại", "label": "Trụ cột 2. COMMERCIAL – Chiến lược thương mại"}, {"id": "trụ-cột-3-content--chiến-lược-nội-dung", "label": "Trụ cột 3. CONTENT – Chiến lược nội dung"}, {"id": "trụ-cột-4-channel--chiến-lược-hệ-sinh-thái-kênh", "label": "Trụ cột 4. CHANNEL – Chiến lược hệ sinh thái kênh"}, {"id": "trụ-cột-5-customer--chiến-lược-khách-hàng", "label": "Trụ cột 5. CUSTOMER – Chiến lược khách hàng"}, {"id": "iv-tổng-hợp-winning-zone-2026", "label": "IV. Tổng hợp Winning Zone 2026"}, {"id": "v-chiến-lược-tăng-trưởng-2027", "label": "V. Chiến lược tăng trưởng 2027"}, {"id": "1-growth-strategy-house", "label": "1. Growth Strategy House"}, {"id": "2-bốn-động-cơ-tăng-trưởng", "label": "2. Bốn động cơ tăng trưởng"}, {"id": "3-business-growth-simulator", "label": "3. Business Growth Simulator"}, {"id": "vi-next-action-plan", "label": "VI. Next Action Plan"}, {"id": "1-ma-trận-ưu-tiên-chiến-lược", "label": "1. Ma trận ưu tiên chiến lược"}, {"id": "2-kế-hoạch-hành-động-90-ngày", "label": "2. Kế hoạch hành động theo từng phase"}, {"id": "3-kpi-framework-đề-xuất", "label": "3. KPI Framework đề xuất"}, {"id": "vii-tổng-kết-working--not-working--next-action", "label": "VII. Tổng kết Working – Not Working – Next Action"}, {"id": "working", "label": "WORKING"}, {"id": "not-working", "label": "NOT WORKING"}, {"id": "next-action", "label": "NEXT ACTION"}, {"id": "viii-đánh-giá-chất-lượng-report-hiện-tại", "label": "VIII. Đánh giá chất lượng report hiện tại"}, {"id": "kết-luận-chiến-lược", "label": "Kết luận chiến lược"}];
const normalize = value => value.normalize('NFC').trim();
export function readSeries(source) {
  const input = source.replace(/^\uFEFF/, '').trim();
  let records;
  if (input.startsWith('[')) {
    try { records = JSON.parse(input); } catch { throw new Error('JSON không hợp lệ.'); }
  } else {
    const firstLine = input.split(/\r?\n/, 1)[0];
    const separator = ['\t', ';', ','].sort((a,b) => firstLine.split(b).length - firstLine.split(a).length)[0];
    const lines = [];
    let fields = [], field = '', quoted = false;
    for (let index = 0; index < input.length; index++) {
      const char = input[index];
      if (char === '"') {
        if (quoted && input[index + 1] === '"') { field += '"'; index++; }
        else if (quoted || !field.length) quoted = !quoted;
        else throw new Error('Kiểm tra dấu ngoặc kép trong CSV.');
      } else if (!quoted && (char === separator || char === '\n')) {
        fields.push(field.replace(/\r$/, '')); field = '';
        if (char === '\n') { lines.push(fields); fields = []; }
      } else field += char;
    }
    if (quoted) throw new Error('Một ô CSV chưa đóng dấu ngoặc kép.');
    lines.push([...fields, field]);
    const columns = lines.shift().map(normalize);
    const required = ['Kỳ', 'Chỉ số', 'Giá trị', 'Đơn vị'];
    if (new Set(columns).size !== columns.length || !required.every(name => columns.includes(name))) {
      throw new Error('Cần các cột Kỳ, Chỉ số, Giá trị, Đơn vị. Có thể thêm Mục tiêu.');
    }
    records = lines.filter(line => line.some(value => value.trim())).map(line => {
      if (line.length !== columns.length) throw new Error('Số cột trong một dòng CSV không khớp tiêu đề.');
      return Object.fromEntries(columns.map((name, index) => [name, line[index]]));
    });
  }
  if (!Array.isArray(records) || !records.length || records.length > 1000) {
    throw new Error('Mỗi lần nhập cần từ 1 đến 1.000 dòng.');
  }
  const keys = new Set();
  return records.map((row, index) => {
    const cell = key => typeof row?.[key] === 'string' ? normalize(row[key]) : row?.[key];
    const period = cell('Kỳ'), metric = cell('Chỉ số'), unit = cell('Đơn vị');
    const number = raw => {
      if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
      if (typeof raw !== 'string' || !/^[+-]?\d+(?:[.,]\d+)?$/.test(raw)) return NaN;
      return Number(raw.replace(',', '.'));
    };
    const value = number(cell('Giá trị'));
    const rawTarget = cell('Mục tiêu');
    const target = rawTarget === undefined || rawTarget === null || rawTarget === '' ? null : number(rawTarget);
    if (typeof period !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(period) ||
        typeof metric !== 'string' || !metric || metric.length > 100 ||
        typeof unit !== 'string' || unit.length > 24 || !Number.isFinite(value) ||
        (target !== null && !Number.isFinite(target))) {
      throw new Error('Dòng '+(index+1)+' cần kỳ YYYY-MM, chỉ số, đơn vị và số không có dấu phân cách hàng nghìn.');
    }
    const key = JSON.stringify([metric.toLowerCase(), period]);
    if (keys.has(key)) throw new Error('Trùng kỳ và chỉ số tại dòng '+(index+1)+'.');
    keys.add(key);
    return {period, metric, unit, value, target};
  });
}

export function mergeSeries(current, uploads) {
  const sections = new Map(current.map(section => [section.id, {...section, notes:[...section.notes]}]));
  for (const upload of uploads) {
    const id = upload.section;
    const section = sections.get(id) ?? {id, rows: [], notes: []};
    const rows = new Map(section.rows.map(row => [JSON.stringify([row.metric.toLowerCase(), row.period]), row]));
    for (const row of JSON.parse(upload.rows_json)) {
      const key = JSON.stringify([row.metric.toLowerCase(), row.period]);
      rows.set(key, row);
    }
    section.rows = [...rows.values()].sort((a,b) => a.metric.localeCompare(b.metric,'vi') || a.period.localeCompare(b.period));
    if (upload.insight && !section.notes.includes(upload.insight)) section.notes.push(upload.insight);
    sections.set(id, section);
  }
  return [...sections.values()];
}


export function sourceUrl(value) {
  const input = value.trim();
  if (!input) return '';
  let url;
  try { url = new URL(input); } catch { throw new Error('Nhập link nguồn đầy đủ, bắt đầu bằng https:// hoặc http://.'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Link nguồn phải dùng HTTPS hoặc HTTP và không chứa thông tin đăng nhập.');
  }
  return url.href;
}

export function analysisPrompt(source, sectionName) {
  const rows=JSON.parse(source.rows_json);
  const csvValue=value=>'"'+String(value ?? '').replaceAll('"','""')+'"';
  const table=rows.map(row=>[row.period,row.metric,row.value,row.unit,row.target].map(csvValue).join(','));
  return [
    'Bạn đang phân tích báo cáo Miss Saigon, mục '+sectionName+'.',
    'Yêu cầu phân tích: '+source.command,
    ...(source.link ? ['Link nguồn dữ liệu: '+source.link] : []),
    'Phân tích theo yêu cầu. Dùng số liệu để dẫn chứng, ghi rõ kỳ và đơn vị. Nếu dữ liệu thiếu để kết luận, nêu rõ cần thêm gì. Trả về phần insight có thể đưa vào báo cáo.',
    table.length ? ['Dữ liệu đã chuẩn hóa (CSV):','Kỳ,Chỉ số,Giá trị,Đơn vị,Mục tiêu',...table].join('\n') :
      'Chưa có bảng chuẩn hóa trong yêu cầu này. Dùng link nguồn hoặc tệp đính kèm nếu truy cập được. Hỏi lại nếu thiếu nguồn.'
  ].join('\n\n');
}

function init() {
  const $ = id => document.getElementById(id);
  const labels = new Map(librarySections.map(({id,label}) => [id,label]));
  const number = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:8});
  const info = $('status');
  const changes = $('change-status');
  const selected = new Set();
  let activeInsightSource;
  const limit = 240000;
  const encoder = new TextEncoder();
  const cached = new Promise((resolve,reject) => {
    const open = indexedDB.open('miss-saigon-raw-library',1);
    open.onupgradeneeded = () => open.result.createObjectStore('sources',{keyPath:'id',autoIncrement:true});
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(new Error('Trình duyệt không mở được kho dữ liệu cục bộ.'));
  });

  function element(tag,text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  async function run(mode, action) {
    const db = await cached;
    return new Promise((resolve,reject) => {
      const transaction = db.transaction('sources',mode);
      const request = action(transaction.objectStore('sources'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(new Error('Không truy cập được nguồn đã lưu trên trình duyệt.'));
    });
  }

  function saveDownload(text,name) {
    const url = URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));
    const anchor = element('a');
    anchor.href=url;
    anchor.download=name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  async function renderSources() {
    const sources = await run('readonly',store=>store.getAll());
    if (!sources.length) {
      $('sources').replaceChildren(element('li','Chưa có nguồn đã lưu.'));
      return;
    }
    $('sources').replaceChildren(...sources.reverse().map(source=>{
      const item = element('li');
      const label = element('label');
      if (source.rows_json!=='[]' || source.insight) {
        const checkbox=element('input');
        checkbox.type='checkbox';
        checkbox.checked=selected.has(source.id);
        checkbox.addEventListener('change',()=>{
          if (checkbox.checked) selected.add(source.id);
          else selected.delete(source.id);
          $('export').hidden=true;
          $('preview').replaceChildren();
          changes.textContent='';
        });
        label.append(checkbox);
      }
      label.append(labels.get(source.section)+' · '+source.title);
      item.append(label);
      if (source.raw || (!source.link && (source.insight || source.command))) {
        const download = element('button','Tải nguồn');
        download.type='button';
        download.addEventListener('click',()=>saveDownload(source.raw||source.insight||source.command,source.filename));
        item.append(download);
      }
      if (source.link) {
        const open = element('a','Mở link nguồn ↗');
        open.href=sourceUrl(source.link);
        open.target='_blank';
        open.rel='noopener noreferrer';
        item.append(item.lastChild===label?'':' ',open);
      }
      if (source.command) {
        const analyze=element('button','Phân tích insight');
        analyze.type='button';
        analyze.addEventListener('click',()=>openInsight(source));
        item.append(' ',analyze);
      }
      return item;
    }));
  }

  for (const [value,label] of labels) $('section').add(new Option(label,value));
  $('upload').addEventListener('submit',async event=>{
    event.preventDefault();
    const button = event.submitter;
    button.disabled=true;
    info.textContent='';
    try {
      const file = $('source').files[0];
      const pasted = $('raw').value;
      const link = sourceUrl($('source-link').value);
      const command = normalize($('insight-command').value);
      const title = normalize($('title').value);
      const section = $('section').value;
      if (!title || !labels.has(section)) throw new Error('Nhập tên nguồn và chọn mục báo cáo.');
      if (file?.size > limit || encoder.encode(pasted).length > limit) throw new Error('Mỗi nguồn hoặc bảng tối đa 240 KB.');
      if (!file && $('archive').checked) throw new Error('Chọn tệp gốc cần lưu.');
      const archive = $('archive').checked || /[.]html?$/i.test(file?.name ?? '');
      if (file && !archive && pasted.trim()) throw new Error('Chọn tệp bảng hoặc dán bảng cho mỗi lần nhập.');
      const raw = file ? await file.text() : pasted;
      const series = archive ? pasted : raw;
      const rows = series.trim() ? readSeries(series) : [];
      if (!raw.trim() && !link && !command) throw new Error('Tải tệp, dán dữ liệu, thêm link nguồn hoặc nhập câu lệnh bổ sung insight.');
      const filename = file?.name ?? (pasted.trim()?'du-lieu-da-dan.txt':'cau-lenh.txt');
      const entry={section,title,filename,raw,link,command,insight:'',rows_json:JSON.stringify(rows)};
      const id=await run('readwrite',store=>store.add(entry));
      if (rows.length) selected.add(id);
      if (command) openInsight({...entry,id});
      $('upload').reset();
      $('export').hidden=true;
      $('preview').replaceChildren();
      changes.textContent='';
      info.textContent=rows.length ? 'Đã lưu nguồn · '+rows.length+' dòng dữ liệu.' : 'Đã lưu nguồn.';
      await renderSources();
    } catch(error) { info.textContent=error.message; }
    finally { button.disabled=false; }
  });

  function openInsight(source) {
    activeInsightSource=source;
    $('insight-source').textContent=labels.get(source.section)+' · '+source.title;
    $('analysis-prompt').value=analysisPrompt(source,labels.get(source.section));
    $('insight-result').value=source.insight??'';
    $('insight-status').textContent='';
    $('insight-panel').hidden=false;
    $('insight-heading').scrollIntoView({block:'start'});
  }

  $('copy-prompt').addEventListener('click',async ()=>{
    const prompt=$('analysis-prompt');
    try {
      await navigator.clipboard.writeText(prompt.value);
      $('insight-status').textContent='Đã sao chép. Dán vào ChatGPT để phân tích.';
    } catch {
      prompt.select();
      $('insight-status').textContent='Đã chọn câu lệnh. Nhấn Ctrl+C hoặc Command+C để sao chép.';
    }
  });

  $('approve-insight').addEventListener('submit',async event=>{
    event.preventDefault();
    if (!activeInsightSource) return;
    const insight=normalize($('insight-result').value);
    if (!insight) return;
    const button=event.submitter;
    button.disabled=true;
    try {
      const source={...activeInsightSource,insight};
      await run('readwrite',store=>store.put(source));
      selected.add(source.id);
      activeInsightSource=source;
      $('export').hidden=true;
      $('preview').replaceChildren();
      changes.textContent='';
      $('insight-status').textContent='Đã lưu kết quả. Bấm Reload report để xem trước.';
      await renderSources();
    } catch(error) {
      $('insight-status').textContent=error.message;
    } finally {
      button.disabled=false;
    }
  });

  $('reload').addEventListener('click',async ()=>{
    const button=$('reload');
    button.disabled=true;
    changes.textContent='Đang so sánh với báo cáo mới nhất…';
    $('export').hidden=true;
    $('preview').replaceChildren();
    try {
      const [response,uploads] = await Promise.all([fetch('./published-data.json',{cache:'no-store'}),run('readonly',store=>store.getAll())]);
      if (!response.ok) throw new Error('Không đọc được bản đã xuất bản trên GitHub Pages.');
      const current=await response.json();
      const chosen=uploads.filter(upload=>selected.has(upload.id));
      if (!chosen.length) { changes.textContent='Chọn nguồn cần cập nhật trong danh sách bên dưới.'; return; }
      const sections=mergeSeries(current.sections,chosen);
      const before=new Map(current.sections.map(section=>[section.id,section]));
      let count=0;
      for (const section of sections) {
        const old=before.get(section.id);
        const keys=new Map((old?.rows??[]).map(row=>[JSON.stringify([row.metric.toLowerCase(),row.period]),row]));
        const list=element('ul');
        for (const row of section.rows) {
          const prev=keys.get(JSON.stringify([row.metric.toLowerCase(),row.period]));
          if (JSON.stringify(prev)===JSON.stringify(row)) continue;
          const describe=entry=>number.format(entry.value)+' '+entry.unit+(entry.target===null?'':' · mục tiêu '+number.format(entry.target));
          list.append(element('li',row.period+' · '+row.metric+' · '+(prev?describe(prev)+' → ':'Thêm mới · ')+describe(row)));
        }
        for (const insight of section.notes) if (!old?.notes.includes(insight)) list.append(element('li','Insight · '+insight));
        if (!list.children.length) continue;
        count+=list.children.length;
        const group=element('details');
        group.open=true;
        group.append(element('summary',labels.get(section.id)??section.id),list);
        $('preview').append(group);
      }
      if (!count) { changes.textContent='Chưa có thay đổi để xuất bản.'; return; }
      $('snapshot').value=JSON.stringify({revision:current.revision+1,publishedAt:new Date().toISOString(),sections},null,2)+'\n';
      changes.textContent=count+' thay đổi đang chờ duyệt.';
      $('export').hidden=false;
    } catch(error) { changes.textContent=error.message; }
    finally { button.disabled=false; }
  });

  $('copy').addEventListener('click',async ()=>{
    try {
      await navigator.clipboard.writeText($('snapshot').value);
      changes.textContent='Đã sao chép. Mở GitHub để commit bản mới.';
    } catch {
      $('snapshot').select();
      changes.textContent='Bản mới đã được chọn sẵn. Nhấn Ctrl+C hoặc Command+C để sao chép.';
    }
  });

  renderSources().catch(error=>{info.textContent=error.message;});
}

if (typeof document !== 'undefined') init();
