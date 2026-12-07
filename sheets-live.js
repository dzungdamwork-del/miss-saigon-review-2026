(() => {
  'use strict';

  const panel = document.getElementById('report-refresh');
  if (!panel) return;
  const status = panel.querySelector('[role="status"]');
  const refresh = panel.querySelector('button');
  const endpoint = new URL('https://docs.google.com/spreadsheets/d/1ZC-B_9oe3C1zbBMxYG7ZX5c6c3kSXZDiquuCdrOwJgo/gviz/tq');
  endpoint.search = new URLSearchParams({
    gid: '2071202602', range: 'A1:M76', headers: '1',
    tqx: 'out:json;responseHandler:deliverSheetData',
  });
  const summaryEndpoint = new URL(endpoint);
  summaryEndpoint.searchParams.set('gid', '325037008');
  summaryEndpoint.searchParams.set('range', 'A4:C43');
  summaryEndpoint.searchParams.set('headers', '0');

  const asMonth = value => {
    const match = /^T(0?[1-9]|1[0-2])\*?$/.exec(value.trim());
    return match ? Number(match[1]) - 1 : -1;
  };
  const number = digits => new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
  const one = number(1), two = number(2), whole = number(0);
  const formats = {
    n: n => whole.format(n), mm: n => one.format(n / 1e6),
    mm2: n => two.format(n / 1e6), bn: n => two.format(n / 1e9),
    k: n => whole.format(n / 1e3), k1: n => one.format(n / 1e3),
    pc: n => two.format(n * 100) + '%', x: n => two.format(n) + '×',
  };
  const bindings = [
    ['.nmv-data table',['nmv:mm','nmv_target:mm','nmv_completion:pc']],
    ['#annual-business table',['gmv_seller:mm','nmv:mm','nmv_target:mm','net_orders','traffic','cr:pc','aov:k','cancel_rate:pc']],
    ['#annual-channels table',['gmv_platform:mm','live_gmv:mm','live_aff:mm2','video_gmv:mm','video_aff:mm','card_gmv:mm']],
    ['#annual-products table',['sku_mse15:mm','sku_mse50:mm','sku_pack:mm','sku_heritage:mm','sku_miss_vn:mm','sku_combo15:mm','sku_combo50:mm','sku_total:mm']],
    ['#annual-commercial table',['aov:k','combo_pack:mm','combo_pack_share:pc','cancels','cancel_rate:pc','gmv_cancel_rate:pc','return_rate:pc']],
    ['#annual-ads table',['ads_cost:mm','ads_roas:x','ads_pgm:x','perf_rate:pc','brand_rate:pc']],
    ['#annual-live-detail table',['live_sessions','live_views:k1','live_ctr:pc','live_sku','live_recorded_gmv:mm','live_hourly:mm2','live_cost_rate:pc']],
    ['#annual-geography table',['geo_hcm','geo_hn','geo_hp','geo_ct','geo_total']],
    ['#annual-owned-video table',['owned_cut','owned_promo','owned_cast','owned_total','video_gmv:mm']],
    ['#affiliate-video-volume + div table',['traffic_owned_new','traffic_aff_new']],
    ['#plan-2027-monthly',['plan_gmv:mm','plan_seller:mm','plan_nmv:mm','plan_orders','plan_cr:pc','plan_aov:k','plan_leakage:pc','plan_cost:mm','plan_cost_rate:pc']],
    ['#plan-2027-channels-monthly',['plan_video_aff:mm','plan_live:mm','plan_card:mm','plan_video:mm','plan_live_aff:mm','plan_ads:mm','plan_roas:x']],
  ];

  function normalize(result) {
    if (result?.status !== 'ok' || result.table?.cols?.length !== 13 ||
      !Array.isArray(result.table.rows)) throw new Error('invalid feed');
    const data = new Map();
    for (const row of result.table.rows) {
      const [key, ...months] = row.c ?? [];
      if (typeof key?.v !== 'string' || !/^[a-z][a-z0-9_]*$/.test(key.v)) continue;
      data.set(key.v, Array.from({length:12}, (_, i) => {
        const value = months[i]?.v;
        return typeof value === 'number' && Number.isFinite(value) ? value : null;
      }));
    }
    if (['nmv','plan_nmv','creator_settled'].some(key => !data.get(key)?.some(Number.isFinite))) {
      throw new Error('incomplete feed');
    }
    const derive = (key, left, right, fn) => data.set(key, Array.from({length:12}, (_, i) => {
      const a = data.get(left)?.[i], b = data.get(right)?.[i];
      return Number.isFinite(a) && Number.isFinite(b) ? fn(a,b) : null;
    }));
    const divide = (a,b) => b > 0 ? a/b : null;
    derive('nmv_completion','nmv','nmv_target',divide);
    derive('live_ctr','live_clicks','live_views',divide);
    derive('live_hourly','live_recorded_gmv','live_hours',divide);
    derive('owned_two','owned_cut','owned_promo',(a,b)=>a+b);
    derive('owned_total','owned_two','owned_cast',(a,b)=>a+b);
    return data;
  }

  function render(data) {
    for (const [selector, columns] of bindings) {
      for (const table of document.querySelectorAll(selector)) {
        const rows = Array.from(table.tBodies).flatMap(body => Array.from(body.rows));
        for (const row of rows) {
          if (!row.cells.length) continue;
          const month = asMonth(row.cells[0].textContent);
          if (month < 0) continue;
          columns.forEach((binding, i) => {
            const [name, format = 'n'] = binding.split(':');
            if (!data.has(name) || !row.cells[i+1]) return;
            const value = data.get(name)[month];
            const cell = row.cells[i+1];
            if (name === 'nmv_completion') {
              cell.replaceChildren();
              if (value === null) cell.textContent = '—';
              else {
                const indicator = document.createElement('span');
                indicator.className = value >= 1 ? 'metric-working' : 'metric-not-working';
                indicator.textContent = formats[format](value);
                cell.append(indicator);
              }
            } else cell.textContent = value === null ? '—' : formats[format](value);
          });
        }
        const caption = table.caption;
        if (caption && !caption.querySelector('.sheet-live-label')) {
          const marker = document.createElement('span');
          marker.className = 'sheet-live-label';
          marker.textContent = ' · Đồng bộ Google Sheets';
          caption.append(marker);
        }
      }
    }
    const quarters = document.querySelectorAll('#plan-2027-quarters tbody tr');
    const sum = (key, first, last) => {
      const series = data.get(key)?.slice(first,last);
      return series?.length === last-first && series.every(Number.isFinite)
        ? series.reduce((a,b)=>a+b,0) : null;
    };
    quarters.forEach((row,i) => {
      const start=i*3,end=start+3;
      const gmv=sum('plan_gmv',start,end), nmv=sum('plan_nmv',start,end), cost=sum('plan_cost',start,end);
      const values=[gmv,nmv,cost,nmv>0 && cost!==null?cost/nmv:null,sum('plan_video_aff',start,end)];
      values.forEach((v,j) => { row.cells[j+1].textContent = v===null ? '—' : formats[j===3?'pc':'bn'](v); });
    });
  }

  function renderSummary(result) {
    if (result?.status !== 'ok' || result.table?.cols?.length !== 3) throw new Error('invalid executive metrics');
    const kpis = [
      ['nmv',5,13,20,'NMV nhà bán','bn'],
      ['gmv',4,14,21,'GMV nhà bán','bn'],
      ['cr',10,18,25,'CR','pc'],
      ['orders',7,16,23,'Net Orders','n'],
      ['aov',8,17,24,'AOV','currency'],
    ];
    const sourceRows = result.table.rows ?? [];
    const datum = (row, group, label) => {
      const cells = sourceRows[row-4]?.c;
      const value = cells?.[2]?.v;
      if (cells?.[0]?.v !== group || cells?.[1]?.v !== label || !Number.isFinite(value)) {
        throw new Error('missing executive metric: ' + label);
      }
      return value;
    };
    const summary = kpis.flatMap(([key,actual,target,completion,label,format]) => [
      [key,datum(actual,'Actual',label),format],
      [key+'-target',datum(target,'Target',label),format],
      [key+'-completion',datum(completion,'%Achieved',label),'pc'],
    ]);
    summary.push(['cancel',datum(43,'Placed order','Cancellation rate'),'pc']);
    summary.push(['cancel-orders',datum(40,'Placed order','Cancelled orders'),'n']);
    for (const [key,value,format] of summary) {
      const node = document.querySelector('#executive-kpis-2026 [data-kpi="' + key + '"]');
      if (!node) continue;
      node.textContent = format === 'bn' ? formats.bn(value)+' tỷ'
        : format === 'currency' ? formats.n(value)+'đ' : formats[format](value);
      if (key.endsWith('-completion') || key === 'cr') {
        const achieved = key === 'cr' ? value >= datum(18,'Target','CR') : value >= 1;
        node.classList.toggle('metric-working',achieved);
        node.classList.toggle('metric-not-working',!achieved);
      }
    }
  }

  async function loadByFetch(url, transform) {
    const response = await fetch(url, {credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6500)});
    if (!response.ok) throw new Error('sheet unavailable');
    const text = await response.text();
    const json = /deliverSheetData\((\{[\s\S]*\})\);?\s*$/.exec(text);
    if (!json) throw new Error('invalid feed');
    return transform(JSON.parse(json[1]));
  }

  function loadInSandbox(url, transform) {
    // Google Visualization's JSONP executes in a sandbox without the report's origin.
    return new Promise((resolve,reject) => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'Tải dữ liệu Google Sheets';
      frame.setAttribute('sandbox','allow-scripts');
      const key = crypto.randomUUID();
      const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener('message',receive);
        frame.remove();
      };
      const receive = event => {
        if (event.source !== frame.contentWindow || event.data?.key !== key) return;
        cleanup();
        try { resolve(transform(event.data.result)); } catch (error) { reject(error); }
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('sheet unavailable'));
      },10000);
      window.addEventListener('message',receive);
      const parent = JSON.stringify(location.origin);
      const safeUrl = url.href.replaceAll('&','&amp;').replaceAll('"','&quot;');
      frame.srcdoc = '<!doctype html><meta charset="utf-8"><script>function deliverSheetData(result) { parent.postMessage({key:"' +
        key + '",result},' + parent + '); }<\/script><script src="' + safeUrl + '"><\/script>';
      panel.append(frame);
    });
  }
  async function fetchFeed(source, transform) {
    const url = new URL(source);
    url.searchParams.set('_', String(Date.now()));
    try { return await loadByFetch(url,transform); } catch { return loadInSandbox(url,transform); }
  }

  async function sync() {
    refresh.disabled = true;
    status.textContent = 'Đang đồng bộ số liệu báo cáo…';
    try {
      const results = await Promise.allSettled([
        fetchFeed(endpoint,normalize).then(render),
        fetchFeed(summaryEndpoint,result => result).then(renderSummary),
      ]);
      const updated = results.filter(result => result.status === 'fulfilled').length;
      const time = new Intl.DateTimeFormat('vi-VN',{
        timeZone:'Asia/Saigon',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',
      }).format(new Date());
      status.textContent = updated === results.length
        ? 'Đã cập nhật số liệu lúc ' + time + ' (giờ Việt Nam).'
        : updated ? 'Đã cập nhật một phần. Phần còn lại hiển thị số liệu có sẵn.'
          : 'Chưa cập nhật được. Báo cáo đang hiển thị số liệu có sẵn.';
    } finally {
      refresh.disabled = false;
    }
  }
  refresh.addEventListener('click',sync);
  sync();
})();
